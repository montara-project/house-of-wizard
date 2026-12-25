package repositories

import (
	"context"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/models"
)

// UserRepository manages the public mirror of Authula's users. Authula owns
// the name, email and image; this table follows them and adds the profile, the
// account state and the role.
type UserRepository struct {
	Crud[models.User]
}

func newUserRepository(base BaseRepository) UserRepository {
	return UserRepository{newCrud(base, spec[models.User]{
		table:  "users",
		label:  "user",
		joins:  `LEFT JOIN roles r ON r.id = t.role_id`,
		doc:    `to_jsonb(t) || jsonb_build_object('role', to_jsonb(r))`,
		sort:   map[string]string{"fullname": "t.fullname", "email": "t.email"},
		search: []string{"t.fullname", "t.email"},
		filters: map[string]string{
			"role_id":   `t.role_id = $%d`,
			"is_active": `t.is_active = $%d`,
		},
		values: func(u models.User) []column {
			return []column{
				{"fullname", u.Fullname}, {"phone", u.Phone}, {"address", u.Address}, {"wallet_address", u.WalletAddress},
				{"is_active", u.IsActive}, {"is_blocked", u.IsBlocked}, {"role_id", u.RoleID},
			}
		},
	})}
}

// Upsert copies an Authula user into the mirror, inserting or refreshing it.
// Everything else is left alone: a new row gets the column defaults.
func (r *UserRepository) Upsert(ctx context.Context, u models.User) error {
	_, err := r.execContext(ctx, `
		INSERT INTO users (id, fullname, email, image)
		VALUES ($1, $2, $3, $4)
		ON CONFLICT (id) DO UPDATE
		SET fullname = EXCLUDED.fullname, email = EXCLUDED.email, image = EXCLUDED.image, updated_at = now()`,
		u.ID, u.Fullname, u.Email, u.Image,
	)
	return err
}

// Reconcile copies every Authula user into the mirror, repairing rows a
// failed hook left missing or stale. Mirror rows of users deleted in Authula
// are kept: they can no longer sign in, and deleting here would wipe the
// roles if Authula ever pointed at the wrong schema.
// ponytail: runs once per boot; a trigger on authula.users would keep the
// mirror exact if drift between boots ever matters.
func (r *UserRepository) Reconcile(ctx context.Context) error {
	_, err := r.execContext(ctx, `
		INSERT INTO users (id, fullname, email, image)
		SELECT id, name, email, image FROM authula.users
		ON CONFLICT (id) DO UPDATE
		SET fullname = EXCLUDED.fullname, email = EXCLUDED.email, image = EXCLUDED.image, updated_at = now()
		WHERE (users.fullname, users.email, users.image) IS DISTINCT FROM (EXCLUDED.fullname, EXCLUDED.email, EXCLUDED.image)`)
	return err
}

// SetRole changes a mirrored user's role.
func (r *UserRepository) SetRole(ctx context.Context, id, roleID uuid.UUID) error {
	res, err := r.execContext(ctx, `UPDATE users SET role_id = $2, updated_at = now() WHERE id = $1`, id, roleID)
	if err != nil {
		return translateWrite(err, "user")
	}
	return requireAffected(res, "user")
}

// Access returns a user's role and whether the account may use the API: it is
// active, not blocked and not deleted.
func (r *UserRepository) Access(ctx context.Context, id uuid.UUID) (roleID uuid.UUID, allowed bool, err error) {
	err = r.queryRowContext(ctx, `
		SELECT role_id, is_active AND NOT is_blocked AND deleted_at IS NULL
		FROM users WHERE id = $1`, id,
	).Scan(&roleID, &allowed)
	return roleID, allowed, translateNotFound("users", err)
}

// Sessions lists a user's live sessions, newest first. Authula stores UTC in
// columns without a time zone.
func (r *UserRepository) Sessions(ctx context.Context, userID uuid.UUID) ([]models.Session, error) {
	rows, err := r.queryContext(ctx, `
		SELECT id, created_at AT TIME ZONE 'UTC', expires_at AT TIME ZONE 'UTC', ip_address, user_agent
		FROM authula.sessions
		WHERE user_id = $1 AND expires_at > now() AT TIME ZONE 'UTC'
		ORDER BY created_at DESC`, userID)
	if err != nil {
		return nil, err
	}
	return collectRows(rows, func(row rowScanner) (s models.Session, err error) {
		err = row.Scan(&s.ID, &s.CreatedAt, &s.ExpiresAt, &s.IPAddress, &s.UserAgent)
		return s, err
	})
}

// AccountProviders lists the ways a user can sign in.
func (r *UserRepository) AccountProviders(ctx context.Context, userID uuid.UUID) ([]models.AccountProvider, error) {
	rows, err := r.queryContext(ctx, `
		SELECT id, created_at AT TIME ZONE 'UTC', provider_id
		FROM authula.accounts
		WHERE user_id = $1
		ORDER BY created_at`, userID)
	if err != nil {
		return nil, err
	}
	return collectRows(rows, func(row rowScanner) (a models.AccountProvider, err error) {
		err = row.Scan(&a.ID, &a.CreatedAt, &a.Provider)
		return a, err
	})
}
