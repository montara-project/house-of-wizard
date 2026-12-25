package repositories

import (
	"context"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/models"
)

// WebinarBatchRepository manages the cohorts of the paid program.
type WebinarBatchRepository struct {
	Crud[models.WebinarBatch]
}

func newWebinarBatchRepository(base BaseRepository) WebinarBatchRepository {
	return WebinarBatchRepository{newCrud(base, spec[models.WebinarBatch]{
		table: "webinar_batches",
		label: "webinar batch",
		joins: `LEFT JOIN instructors i ON i.id = t.instructor_id LEFT JOIN users iu ON iu.id = i.user_id
			LEFT JOIN instructors a ON a.id = t.assistant_id LEFT JOIN users au ON au.id = a.user_id`,
		doc:     `to_jsonb(t) || jsonb_build_object('instructor', ` + instructorDoc("i", "iu") + `, 'assistant', ` + instructorDoc("a", "au") + `)`,
		sort:    map[string]string{"name": "t.name", "batch": "t.batch", "type": "t.type", "start_date": "t.start_date", "end_date": "t.end_date"},
		search:  []string{"t.name", "iu.fullname"},
		filters: map[string]string{"is_active": `t.is_active = $%d`, "type": `t.type = $%d`},
		values: func(b models.WebinarBatch) []column {
			return []column{
				{"instructor_id", b.InstructorID}, {"assistant_id", b.AssistantID}, {"name", b.Name}, {"batch", b.Batch}, {"type", b.Type},
				{"start_date", b.StartDate}, {"end_date", b.EndDate}, {"duration", b.Duration}, {"is_active", b.IsActive},
			}
		},
	})}
}

// Active returns the batch that is open now: the newest active one, or nil.
func (r *WebinarBatchRepository) Active(ctx context.Context) (*models.WebinarBatch, error) {
	return optional(r.first(ctx, `t.is_active`, "t.start_date DESC"))
}

// WebinarPrivateRepository manages the sessions of a batch.
type WebinarPrivateRepository struct {
	Crud[models.WebinarPrivate]
}

func newWebinarPrivateRepository(base BaseRepository) WebinarPrivateRepository {
	return WebinarPrivateRepository{newCrud(base, spec[models.WebinarPrivate]{
		table: "webinar_privates",
		label: "webinar private",
		joins: `LEFT JOIN webinar_batches b ON b.id = t.webinar_batch_id LEFT JOIN categories c ON c.id = t.category_id
			LEFT JOIN instructors i ON i.id = t.instructor_id LEFT JOIN users iu ON iu.id = i.user_id`,
		doc: `to_jsonb(t) || jsonb_build_object('webinar_batch', to_jsonb(b), 'category', to_jsonb(c), 'instructor', ` + instructorDoc("i", "iu") + `)`,
		sort: map[string]string{
			"title": "t.title", "start_date": "t.start_date", "end_date": "t.end_date", "recording_price": "t.recording_price", "is_active": "t.is_active",
		},
		search: []string{"t.title", "b.name", "iu.fullname"},
		filters: map[string]string{
			"webinar_batch_id": `t.webinar_batch_id = $%d`,
			"category_id":      `t.category_id = $%d`,
			"instructor_id":    `t.instructor_id = $%d`,
		},
		values: func(w models.WebinarPrivate) []column {
			return []column{
				{"webinar_batch_id", w.WebinarBatchID}, {"instructor_id", w.InstructorID}, {"category_id", w.CategoryID},
				{"title", w.Title}, {"description", w.Description}, {"start_date", w.StartDate}, {"end_date", w.EndDate},
				{"webinar_url", w.WebinarURL}, {"recording_url", w.RecordingURL}, {"recording_price", w.RecordingPrice},
				{"recording_period", w.RecordingPeriod}, {"is_active", w.IsActive}, {"is_practice", w.IsPractice}, {"chain_id", w.ChainID},
			}
		},
		fixed: func(w models.WebinarPrivate) []column { return []column{{"slug", w.Slug}} },
	})}
}

// Insert adds a session under a slug made from its title.
func (r *WebinarPrivateRepository) Insert(ctx context.Context, w models.WebinarPrivate) error {
	var err error
	if w.Slug, err = r.uniqueSlug(ctx, w.Title, w.ID); err != nil {
		return err
	}
	return r.Crud.Insert(ctx, w)
}

// currentMember is true when $1 has a live, running membership of a batch.
func currentMember(batchID string) string {
	return `EXISTS (
		SELECT 1 FROM webinar_private_members m
		WHERE m.user_id = $1 AND m.webinar_batch_id = ` + batchID + ` AND NOT m.is_alumni AND m.deleted_at IS NULL)`
}

// Today returns the session held today in one of the user's batches, or nil,
// and how many members attended it.
func (r *WebinarPrivateRepository) Today(ctx context.Context, userID uuid.UUID, chainID string) (*models.WebinarPrivate, int64, error) {
	live, err := optional(r.first(ctx, currentMember("t.webinar_batch_id")+` AND t.chain_id = $2 AND `+heldToday, "t.start_date", userID, chainID))
	if err != nil || live == nil {
		return nil, 0, err
	}

	var total int64
	err = r.queryRowContext(ctx, `
		SELECT count(*) FROM webinar_private_attendances
		WHERE webinar_private_id = $1 AND deleted_at IS NULL`, live.ID).Scan(&total)
	return live, total, err
}

// WebinarPrivatePlanRepository manages the prices of a batch.
type WebinarPrivatePlanRepository struct {
	Crud[models.WebinarPrivatePlan]
}

func newWebinarPrivatePlanRepository(base BaseRepository) WebinarPrivatePlanRepository {
	return WebinarPrivatePlanRepository{newCrud(base, spec[models.WebinarPrivatePlan]{
		table:   "webinar_private_plans",
		label:   "webinar private plan",
		joins:   `LEFT JOIN webinar_batches b ON b.id = t.webinar_batch_id`,
		doc:     `to_jsonb(t) || jsonb_build_object('webinar_batch', to_jsonb(b))`,
		sort:    map[string]string{"title": "t.title", "base_price": "t.base_price", "selling_price": "t.selling_price", "discount": "t.discount"},
		search:  []string{"t.title", "b.name"},
		filters: map[string]string{"webinar_batch_id": `t.webinar_batch_id = $%d`, "is_active": `t.is_active = $%d`},
		values: func(p models.WebinarPrivatePlan) []column {
			return []column{
				{"webinar_batch_id", p.WebinarBatchID}, {"title", p.Title}, {"description", p.Description}, {"discount", p.Discount},
				{"base_price", p.BasePrice}, {"selling_price", p.SellingPrice}, {"features", toJSON(p.Features)}, {"is_active", p.IsActive},
			}
		},
	})}
}

// ByTransaction returns the plan a transaction paid for, or nil.
func (r *WebinarPrivatePlanRepository) ByTransaction(ctx context.Context, transactionID uuid.UUID) (*models.WebinarPrivatePlan, error) {
	return optional(r.first(ctx, `t.id IN (SELECT webinar_private_plan_id FROM transaction_details WHERE transaction_id = $1)`, "t.created_at", transactionID))
}
