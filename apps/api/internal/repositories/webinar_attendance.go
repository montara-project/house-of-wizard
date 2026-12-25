package repositories

import (
	"context"
	"database/sql"
	"encoding/json"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
)

// WebinarAttendanceRepository records who attended a public webinar.
type WebinarAttendanceRepository struct {
	Crud[models.WebinarAttendance]
}

func newWebinarAttendanceRepository(base BaseRepository) WebinarAttendanceRepository {
	return WebinarAttendanceRepository{newCrud(base, spec[models.WebinarAttendance]{
		table: "webinar_attendances",
		label: "webinar attendance",
		joins: `LEFT JOIN webinars w ON w.id = t.webinar_id LEFT JOIN categories c ON c.id = w.category_id`,
		doc: `to_jsonb(t) || jsonb_build_object('webinar',
			CASE WHEN w.id IS NOT NULL THEN to_jsonb(w) || jsonb_build_object('category', to_jsonb(c)) END)`,
		sort:   map[string]string{"fullname": "t.fullname", "check_in": "t.check_in"},
		search: []string{"t.fullname", "t.wallet_address", "w.title"},
		filters: map[string]string{
			"user_id":        `t.user_id = $%d`,
			"webinar_id":     `t.webinar_id = $%d`,
			"wallet_address": `t.wallet_address = $%d`,
		},
		values: func(a models.WebinarAttendance) []column {
			return []column{
				{"webinar_id", a.WebinarID}, {"fullname", a.Fullname}, {"check_in", a.CheckIn},
				{"wallet_address", a.WalletAddress}, {"metadata", jsonObject(a.Metadata)},
			}
		},
		fixed: func(a models.WebinarAttendance) []column { return []column{{"user_id", a.UserID}} },
	})}
}

// jsonObject defaults a missing JSON value to an empty object.
func jsonObject(raw json.RawMessage) []byte {
	if len(raw) == 0 || string(raw) == "null" {
		return []byte("{}")
	}
	return raw
}

// logAttendances copies attendances of known users into the history. An entry
// that is already there is skipped, so repeating it adds nothing. $1 limits it
// to one attendance; NULL takes them all.
const logAttendances = `
	INSERT INTO webinar_log_attendances (user_id, attendance_at, type, webinar)
	SELECT a.user_id, a.check_in, '` + constant.AttendanceMiniCourse + `', jsonb_build_object(
		'title', w.title, 'instructor', w.speakers, 'category', coalesce(c.name, ''),
		'start_date', w.start_date, 'end_date', w.end_date)
	FROM webinar_attendances a
	JOIN webinars w ON w.id = a.webinar_id
	LEFT JOIN categories c ON c.id = w.category_id
	WHERE a.user_id IS NOT NULL AND a.deleted_at IS NULL AND ($1::uuid IS NULL OR a.id = $1)
		AND NOT EXISTS (
			SELECT 1 FROM webinar_log_attendances l
			WHERE l.user_id = a.user_id AND l.attendance_at = a.check_in AND l.type = '` + constant.AttendanceMiniCourse + `'
				AND l.webinar->>'title' = w.title
		)`

// Attend records a signed-in user's attendance and its history entry. Each
// user attends a webinar once.
func (r *WebinarAttendanceRepository) Attend(ctx context.Context, a models.WebinarAttendance) error {
	return lib.WithTransaction(ctx, r.DB, func(tx *sql.Tx) error {
		if err := lockUser(ctx, tx, *a.UserID); err != nil {
			return err
		}

		var open, attended bool
		err := tx.QueryRowContext(ctx, `
			SELECT
				EXISTS (SELECT 1 FROM webinars WHERE id = $1 AND deleted_at IS NULL),
				EXISTS (SELECT 1 FROM webinar_attendances WHERE webinar_id = $1 AND user_id = $2 AND deleted_at IS NULL)`,
			a.WebinarID, a.UserID,
		).Scan(&open, &attended)
		if err != nil {
			return err
		}
		if !open {
			return apperr.New(apperr.KindNotFound, "webinar not found")
		}
		if attended {
			return apperr.New(apperr.KindConflict, "you have already attended this webinar")
		}

		if err := r.insert(ctx, tx, a); err != nil {
			return err
		}
		_, err = tx.ExecContext(ctx, logAttendances, a.ID)
		return err
	})
}

// LatestByUser returns the user's most recent attendance.
func (r *WebinarAttendanceRepository) LatestByUser(ctx context.Context, userID uuid.UUID) (models.WebinarAttendance, error) {
	return r.first(ctx, `t.user_id = $1`, "t.check_in DESC", userID)
}

// ByUserAndSlug returns the user's attendance of one webinar, or nil.
func (r *WebinarAttendanceRepository) ByUserAndSlug(ctx context.Context, userID uuid.UUID, slug string) (*models.WebinarAttendance, error) {
	return optional(r.first(ctx, `t.user_id = $1 AND w.slug = $2 AND w.deleted_at IS NULL`, "t.check_in DESC", userID, slug))
}

// LatestByWallet returns the last attendance of a webinar from a wallet.
func (r *WebinarAttendanceRepository) LatestByWallet(ctx context.Context, webinarID uuid.UUID, wallet string) (models.WebinarAttendance, error) {
	return r.first(ctx, `t.webinar_id = $1 AND t.wallet_address = $2`, "t.check_in DESC", webinarID, wallet)
}

// WebinarLogAttendanceRepository keeps the attendance history of each user.
type WebinarLogAttendanceRepository struct {
	Crud[models.WebinarLogAttendance]
}

func newWebinarLogAttendanceRepository(base BaseRepository) WebinarLogAttendanceRepository {
	return WebinarLogAttendanceRepository{newCrud(base, spec[models.WebinarLogAttendance]{
		table:   "webinar_log_attendances",
		label:   "webinar log attendance",
		sort:    map[string]string{"attendance_at": "t.attendance_at", "type": "t.type"},
		order:   "t.attendance_at DESC",
		search:  []string{"t.webinar->>'title'", "t.webinar->>'instructor'"},
		filters: map[string]string{"user_id": `t.user_id = $%d`, "type": `t.type = $%d`},
		values: func(l models.WebinarLogAttendance) []column {
			return []column{{"user_id", l.UserID}, {"attendance_at", l.AttendanceAt}, {"type", l.Type}, {"webinar", toJSON(l.Webinar)}}
		},
	})}
}

// toJSON encodes a model value for a jsonb column. The types it is used on
// hold only strings, numbers and times, so encoding cannot fail.
func toJSON(v any) []byte {
	raw, err := json.Marshal(v)
	if err != nil {
		panic(err)
	}
	return raw
}

// Sync adds the history entries missing for recorded attendances and returns
// how many it added.
func (r *WebinarLogAttendanceRepository) Sync(ctx context.Context) (int64, error) {
	res, err := r.execContext(ctx, logAttendances, nil)
	if err != nil {
		return 0, err
	}
	return res.RowsAffected()
}
