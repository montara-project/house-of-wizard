package repositories

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log/slog"
	"strings"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
)

// column is one value of an insert or update. Names are literals in this
// package, never request input.
type column struct {
	name  string
	value any
}

// entity is a model with an id; every struct embedding models.Base is one.
type entity interface {
	RowID() uuid.UUID
}

// executor is the write surface shared by *sql.DB and *sql.Tx.
type executor interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

// spec describes one table to CRUD. The row is aliased "t" everywhere.
type spec[T entity] struct {
	table string
	// label names the resource in errors ("webinar not found").
	label string
	// joins are LEFT JOINs that doc reads its relations from.
	joins string
	// doc is the jsonb expression of the returned document. Models decode it by
	// their json tags, which match the column names, so a relation is one more
	// key instead of one more scan function. Defaults to the bare row.
	doc string
	// sort whitelists the columns a `sorted` value may order by, on top of the
	// timestamps every table has.
	sort map[string]string
	// order is the default order; "t.created_at DESC" when empty.
	order string
	// search lists the columns a search term matches.
	search []string
	// filters maps a filter name to its SQL condition, with one %d placeholder.
	filters map[string]string
	// values are the columns written on both insert and update.
	values func(T) []column
	// fixed are the columns written once, on insert.
	fixed func(T) []column
}

// Crud implements the operations every resource shares, over one spec.
// Repositories embed it and add what is specific to their table.
type Crud[T entity] struct {
	BaseRepository
	spec spec[T]
}

func newCrud[T entity](base BaseRepository, s spec[T]) Crud[T] {
	if s.doc == "" {
		s.doc = "to_jsonb(t)"
	}
	if s.order == "" {
		s.order = "t.created_at DESC"
	}
	sort := map[string]string{"created_at": "t.created_at", "updated_at": "t.updated_at"}
	for name, col := range s.sort {
		sort[name] = col
	}
	s.sort = sort
	return Crud[T]{BaseRepository: base, spec: s}
}

// scanDocument decodes the single jsonb column of a document query.
func scanDocument[T any](row rowScanner) (T, error) {
	var (
		out T
		raw []byte
	)
	if err := row.Scan(&raw); err != nil {
		return out, err
	}
	return out, json.Unmarshal(raw, &out)
}

// from renders the FROM clause shared by the read queries.
func (r *Crud[T]) from() string {
	return fmt.Sprintf(`%s t %s`, r.spec.table, r.spec.joins)
}

// where builds the conditions shared by List and Count.
func (r *Crud[T]) where(p ListParams) (*whereBuilder, error) {
	w := newWhere(`t.deleted_at IS NULL`)
	w.search(p.Search, r.spec.search...)
	for name, value := range p.Filters {
		cond, ok := r.spec.filters[name]
		if !ok {
			return nil, fmt.Errorf("%s: unknown filter %q", r.spec.table, name)
		}
		w.add(cond, value)
	}
	return w, nil
}

// List returns one page of live rows. Callers clamp offset and limit first
// (see dtos.ListQuery.Clamp).
func (r *Crud[T]) List(ctx context.Context, p ListParams) ([]T, error) {
	w, err := r.where(p)
	if err != nil {
		return nil, err
	}
	where, args, limit, offset := w.page(p)

	// The id breaks ties, so rows sharing a sort value keep their page.
	rows, err := r.queryContext(ctx, fmt.Sprintf(
		`SELECT %s FROM %s WHERE %s ORDER BY %s, t.id DESC LIMIT $%d OFFSET $%d`,
		r.spec.doc, r.from(), where, resolveOrder(p.Sorted, r.spec.sort, r.spec.order), limit, offset,
	), args...)
	if err != nil {
		return nil, err
	}
	return collectRows(rows, scanDocument[T])
}

// Count returns how many live rows match the List filters.
func (r *Crud[T]) Count(ctx context.Context, p ListParams) (int64, error) {
	w, err := r.where(p)
	if err != nil {
		return 0, err
	}
	return r.countRows(ctx, r.from(), w)
}

// Get returns one live row by id.
func (r *Crud[T]) Get(ctx context.Context, id uuid.UUID) (T, error) {
	return r.first(ctx, `t.id = $1`, "", id)
}

// first returns the first live row matching cond, or a 404.
func (r *Crud[T]) first(ctx context.Context, cond, order string, args ...any) (T, error) {
	query := fmt.Sprintf(`SELECT %s FROM %s WHERE %s AND t.deleted_at IS NULL`, r.spec.doc, r.from(), cond)
	if order != "" {
		query += " ORDER BY " + order
	}
	out, err := scanDocument[T](r.queryRowContext(ctx, query+" LIMIT 1", args...))
	return out, translateNotFound(r.spec.table, err)
}

// Insert persists a new row.
func (r *Crud[T]) Insert(ctx context.Context, v T) error {
	return r.insert(ctx, r.DB, v)
}

// insert is Insert on a transaction or the pool.
func (r *Crud[T]) insert(ctx context.Context, db executor, v T) error {
	cols := append([]column{{"id", v.RowID()}}, r.spec.values(v)...)
	if r.spec.fixed != nil {
		cols = append(cols, r.spec.fixed(v)...)
	}

	names, marks, args := make([]string, len(cols)), make([]string, len(cols)), make([]any, len(cols))
	for i, c := range cols {
		names[i], marks[i], args[i] = c.name, fmt.Sprintf("$%d", i+1), c.value
	}

	query := fmt.Sprintf(`INSERT INTO %s (%s) VALUES (%s)`, r.spec.table, strings.Join(names, ", "), strings.Join(marks, ", "))
	slog.Debug("query", "sql", query)
	_, err := db.ExecContext(ctx, query, args...)
	return translateWrite(err, r.spec.label)
}

// Update rewrites every updatable column of a live row.
func (r *Crud[T]) Update(ctx context.Context, v T) error {
	cols := r.spec.values(v)
	sets, args := []string{"updated_at = now()"}, []any{v.RowID()}
	for _, c := range cols {
		args = append(args, c.value)
		sets = append(sets, fmt.Sprintf("%s = $%d", c.name, len(args)))
	}

	res, err := r.execContext(ctx, fmt.Sprintf(
		`UPDATE %s SET %s WHERE id = $1 AND deleted_at IS NULL`, r.spec.table, strings.Join(sets, ", "),
	), args...)
	if err != nil {
		return translateWrite(err, r.spec.label)
	}
	return requireAffected(res, r.spec.label)
}

// Delete soft-removes one row by stamping deleted_at.
func (r *Crud[T]) Delete(ctx context.Context, id uuid.UUID) error {
	return r.mutate(ctx, `UPDATE %s SET deleted_at = now(), updated_at = now() WHERE id = $1 AND deleted_at IS NULL`, id)
}

// Restore clears deleted_at on a soft-deleted row.
func (r *Crud[T]) Restore(ctx context.Context, id uuid.UUID) error {
	return r.mutate(ctx, `UPDATE %s SET deleted_at = NULL, updated_at = now() WHERE id = $1 AND deleted_at IS NOT NULL`, id)
}

// ForceDelete permanently removes the row, whether or not it is trashed.
// References from other tables surface as a conflict.
func (r *Crud[T]) ForceDelete(ctx context.Context, id uuid.UUID) error {
	return r.mutate(ctx, `DELETE FROM %s WHERE id = $1`, id)
}

func (r *Crud[T]) mutate(ctx context.Context, query string, id uuid.UUID) error {
	res, err := r.execContext(ctx, fmt.Sprintf(query, r.spec.table), id)
	if err != nil {
		return translateForeignKey(translateWrite(err, r.spec.label), r.spec.label+" is still referenced by other records")
	}
	return requireAffected(res, r.spec.label)
}

// maxSlugLen leaves room for the suffix a taken slug gets.
const maxSlugLen = 100

// uniqueSlug derives a slug from title that no live row of the table uses.
// ponytail: two creates racing on one title can still pick the same slug; the
// unique index refuses the second with a 409 and a retry succeeds.
func (r *Crud[T]) uniqueSlug(ctx context.Context, title string, id uuid.UUID) (string, error) {
	slug := lib.Slugify(title, maxSlugLen)
	if slug == "" {
		slug = id.String()
	}

	var taken bool
	err := r.queryRowContext(ctx, fmt.Sprintf(
		`SELECT EXISTS (SELECT 1 FROM %s WHERE slug = $1 AND deleted_at IS NULL)`, r.spec.table,
	), slug).Scan(&taken)
	if err != nil || !taken {
		return slug, err
	}
	// The tail of a UUIDv7 is random; its head is a timestamp.
	return slug + "-" + id.String()[28:], nil
}

// userDoc is the public part of a joined user row. The full row also carries
// the phone and address, which only the user and admins may read.
func userDoc(alias string) string {
	return fmt.Sprintf(`CASE WHEN %[1]s.id IS NOT NULL THEN jsonb_build_object('id', %[1]s.id, 'fullname', %[1]s.fullname, 'email', %[1]s.email) END`, alias)
}

// instructorDoc is the public part of a joined instructor and its user: the
// active batch is readable without signing in, so the balances and the email
// stay out.
func instructorDoc(alias, user string) string {
	return fmt.Sprintf(`CASE WHEN %[1]s.id IS NOT NULL THEN jsonb_build_object(
		'id', %[1]s.id, 'user_id', %[1]s.user_id, 'status', %[1]s.status, 'bio', %[1]s.bio, 'image', %[1]s.image,
		'is_active', %[1]s.is_active, 'is_verified', %[1]s.is_verified,
		'created_at', %[1]s.created_at, 'updated_at', %[1]s.updated_at,
		'user', jsonb_build_object('id', %[2]s.id, 'fullname', %[2]s.fullname)) END`, alias, user)
}

// errAccess is the answer to a user asking for a batch they have not joined.
var errAccess = apperr.New(apperr.KindForbidden, "you do not have access to this webinar")
