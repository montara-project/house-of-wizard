package repositories

import (
	"context"
	"database/sql"

	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
)

// InstructorRepository manages the users who teach.
type InstructorRepository struct {
	Crud[models.Instructor]
}

func newInstructorRepository(base BaseRepository) InstructorRepository {
	return InstructorRepository{newCrud(base, spec[models.Instructor]{
		table:  "instructors",
		label:  "instructor",
		joins:  `LEFT JOIN users u ON u.id = t.user_id`,
		doc:    `to_jsonb(t) || jsonb_build_object('user', ` + userDoc("u") + `)`,
		sort:   map[string]string{"status": "t.status", "fullname": "u.fullname"},
		search: []string{"u.fullname", "u.email"},
		filters: map[string]string{
			"status": `t.status = $%d`,
			// The instructor and the assistant of one batch.
			"webinar_batch_id": `t.id IN (SELECT unnest(ARRAY[b.instructor_id, b.assistant_id]) FROM webinar_batches b WHERE b.id = $%d)`,
		},
		values: func(i models.Instructor) []column {
			return []column{
				{"status", i.Status}, {"bio", i.Bio}, {"image", i.Image}, {"is_active", i.IsActive}, {"is_verified", i.IsVerified},
				{"balance", i.Balance}, {"total_withdraw", i.TotalWithdraw}, {"total_withdraw_fee", i.TotalWithdrawFee},
			}
		},
		fixed: func(i models.Instructor) []column { return []column{{"user_id", i.UserID}} },
	})}
}

// Insert adds an instructor and gives a plain user the instructor role. Any
// other role stays, so an admin who teaches remains an admin.
func (r *InstructorRepository) Insert(ctx context.Context, i models.Instructor) error {
	return lib.WithTransaction(ctx, r.DB, func(tx *sql.Tx) error {
		if err := r.insert(ctx, tx, i); err != nil {
			return err
		}
		_, err := tx.ExecContext(ctx, `
			UPDATE users SET role_id = $2, updated_at = now()
			WHERE id = $1 AND role_id = $3`,
			i.UserID, constant.RoleInstructorID, constant.RoleUserID)
		return err
	})
}
