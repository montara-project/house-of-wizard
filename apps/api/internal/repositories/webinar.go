package repositories

import (
	"context"
	"errors"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
)

// WebinarRepository manages the public webinars.
type WebinarRepository struct {
	Crud[models.Webinar]
}

// startOfToday is midnight in the application's time zone.
const startOfToday = `date_trunc('day', now(), '` + constant.AppTimezone + `')`

// heldToday matches the active sessions that start and end today.
const heldToday = `t.is_active AND t.start_date >= ` + startOfToday + ` AND t.end_date < ` + startOfToday + ` + interval '1 day'`

func newWebinarRepository(base BaseRepository) WebinarRepository {
	return WebinarRepository{newCrud(base, spec[models.Webinar]{
		table: "webinars",
		label: "webinar",
		joins: `LEFT JOIN categories c ON c.id = t.category_id`,
		doc: `to_jsonb(t) || jsonb_build_object('category', to_jsonb(c), 'total_participant',
			(SELECT count(*) FROM webinar_attendances a WHERE a.webinar_id = t.id AND a.deleted_at IS NULL))`,
		sort: map[string]string{
			"title": "t.title", "speakers": "t.speakers", "start_date": "t.start_date", "end_date": "t.end_date", "is_active": "t.is_active",
		},
		order:  "t.start_date DESC",
		search: []string{"t.title", "t.speakers"},
		filters: map[string]string{
			"status":      `t.is_active = ($%d::text = '` + constant.WebinarActive + `')`,
			"chain_id":    `t.chain_id = $%d`,
			"category_id": `t.category_id = $%d`,
		},
		values: func(w models.Webinar) []column {
			return []column{
				{"title", w.Title}, {"description", w.Description}, {"speakers", w.Speakers}, {"category_id", w.CategoryID},
				{"start_date", w.StartDate}, {"end_date", w.EndDate}, {"webinar_url", w.WebinarURL}, {"recording_url", w.RecordingURL},
				{"ipfs_cid", w.IpfsCID}, {"is_active", w.IsActive}, {"is_premium", w.IsPremium}, {"chain_id", w.ChainID},
			}
		},
		// Published links use the slug, so renaming a webinar keeps it.
		fixed: func(w models.Webinar) []column { return []column{{"slug", w.Slug}} },
	})}
}

// Insert adds a webinar under a slug made from its title.
func (r *WebinarRepository) Insert(ctx context.Context, w models.Webinar) error {
	var err error
	if w.Slug, err = r.uniqueSlug(ctx, w.Title, w.ID); err != nil {
		return err
	}
	return r.Crud.Insert(ctx, w)
}

// GetBySlug returns one live webinar.
func (r *WebinarRepository) GetBySlug(ctx context.Context, slug string) (models.Webinar, error) {
	return r.first(ctx, `t.slug = $1`, "", slug)
}

// Today returns the webinar held today on a chain, or nil.
func (r *WebinarRepository) Today(ctx context.Context, chainID string) (*models.Webinar, error) {
	return optional(r.first(ctx, `t.chain_id = $1 AND `+heldToday, "t.start_date", chainID))
}

// ArchivePast deactivates the webinars that ended before today and returns how
// many it changed.
func (r *WebinarRepository) ArchivePast(ctx context.Context) (int64, error) {
	res, err := r.execContext(ctx, `
		UPDATE webinars SET is_active = false, updated_at = now()
		WHERE is_active AND end_date < `+startOfToday)
	if err != nil {
		return 0, err
	}
	return res.RowsAffected()
}

// optional turns a miss into nil, for lookups where nothing is a valid answer.
func optional[T any](v T, err error) (*T, error) {
	var ae *apperr.Error
	if errors.As(err, &ae) && ae.Kind == apperr.KindNotFound {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &v, nil
}

// WebinarEnrollRepository manages access to premium webinars.
type WebinarEnrollRepository struct {
	Crud[models.WebinarEnroll]
}

func newWebinarEnrollRepository(base BaseRepository) WebinarEnrollRepository {
	return WebinarEnrollRepository{newCrud(base, spec[models.WebinarEnroll]{
		table:  "webinar_enrolls",
		label:  "webinar enroll",
		joins:  `LEFT JOIN users u ON u.id = t.user_id LEFT JOIN webinars w ON w.id = t.webinar_id`,
		doc:    `to_jsonb(t) || jsonb_build_object('user', ` + userDoc("u") + `, 'webinar', to_jsonb(w))`,
		sort:   map[string]string{"expired_at": "t.expired_at"},
		search: []string{"u.fullname", "u.email", "w.title"},
		filters: map[string]string{
			"user_id":    `t.user_id = $%d`,
			"webinar_id": `t.webinar_id = $%d`,
		},
		values: func(e models.WebinarEnroll) []column {
			return []column{{"user_id", e.UserID}, {"webinar_id", e.WebinarID}, {"expired_at", e.ExpiredAt}}
		},
	})}
}

// AnalyticsRepository aggregates the figures of the admin overview.
type AnalyticsRepository struct {
	BaseRepository
}

// Overview counts transactions, active users and mini-course attendances.
func (r *AnalyticsRepository) Overview(ctx context.Context) (models.AnalyticsOverview, error) {
	return scanDocument[models.AnalyticsOverview](r.queryRowContext(ctx, `
		SELECT jsonb_build_object(
			'transaction_total', (SELECT count(*) FROM transactions WHERE deleted_at IS NULL),
			'transaction_statuses', (
				SELECT coalesce(jsonb_agg(s ORDER BY s.count DESC), '[]')
				FROM (
					SELECT payment_status AS status, count(*) AS count
					FROM transactions WHERE deleted_at IS NULL GROUP BY payment_status
				) s
			),
			'active_user_total', (SELECT count(*) FROM users WHERE is_active AND deleted_at IS NULL),
			'mini_course_total', (SELECT count(*) FROM webinars WHERE deleted_at IS NULL),
			'mini_courses', (
				SELECT coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'title', w.title, 'attendance_count', coalesce(a.count, 0)) ORDER BY w.start_date DESC), '[]')
				FROM webinars w
				LEFT JOIN (
					SELECT webinar_id, count(*) AS count
					FROM webinar_attendances WHERE deleted_at IS NULL GROUP BY webinar_id
				) a ON a.webinar_id = w.id
				WHERE w.deleted_at IS NULL
			)
		)`))
}

// lockUser takes the user's row lock, so one user's concurrent requests run
// their check-then-insert one at a time.
func lockUser(ctx context.Context, tx executor, id uuid.UUID) error {
	var locked uuid.UUID
	return translateNotFound("users", tx.QueryRowContext(ctx, `SELECT id FROM users WHERE id = $1 FOR UPDATE`, id).Scan(&locked))
}
