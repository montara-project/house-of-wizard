package repositories

import (
	"context"
	"database/sql"
	"errors"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
)

// WebinarPrivateMemberRepository manages who belongs to a batch.
type WebinarPrivateMemberRepository struct {
	Crud[models.WebinarPrivateMember]
}

func newWebinarPrivateMemberRepository(base BaseRepository) WebinarPrivateMemberRepository {
	return WebinarPrivateMemberRepository{newCrud(base, spec[models.WebinarPrivateMember]{
		table: "webinar_private_members",
		label: "webinar private member",
		joins: `LEFT JOIN users u ON u.id = t.user_id LEFT JOIN webinar_batches b ON b.id = t.webinar_batch_id
			LEFT JOIN webinar_privates p ON p.id = t.webinar_private_id`,
		doc:    `to_jsonb(t) || jsonb_build_object('user', ` + userDoc("u") + `, 'webinar_batch', to_jsonb(b), 'webinar_private', to_jsonb(p))`,
		sort:   map[string]string{"fullname": "u.fullname", "start_date": "t.start_date", "end_date": "t.end_date"},
		search: []string{"u.fullname", "u.email", "b.name"},
		filters: map[string]string{
			"user_id":          `t.user_id = $%d`,
			"webinar_batch_id": `t.webinar_batch_id = $%d`,
		},
		values: func(m models.WebinarPrivateMember) []column {
			return []column{
				{"user_id", m.UserID}, {"webinar_batch_id", m.WebinarBatchID}, {"webinar_private_id", m.WebinarPrivateID},
				{"certificate_url", m.CertificateURL}, {"start_date", m.StartDate}, {"end_date", m.EndDate}, {"is_alumni", m.IsAlumni},
			}
		},
	})}
}

// joinMember is shared by the resources that hang off a membership.
const joinMember = `LEFT JOIN webinar_private_members m ON m.id = t.webinar_private_member_id LEFT JOIN users u ON u.id = m.user_id
	LEFT JOIN webinar_privates p ON p.id = t.webinar_private_id`

// memberDoc adds the membership, with its user, and the session to a document.
func memberDoc() string {
	return `to_jsonb(t) || jsonb_build_object('webinar_private', to_jsonb(p), 'webinar_private_member',
		CASE WHEN m.id IS NOT NULL THEN to_jsonb(m) || jsonb_build_object('user', ` + userDoc("u") + `) END)`
}

// WebinarPrivateAttendanceRepository records which members attended a session.
type WebinarPrivateAttendanceRepository struct {
	Crud[models.WebinarPrivateAttendance]
}

func newWebinarPrivateAttendanceRepository(base BaseRepository) WebinarPrivateAttendanceRepository {
	return WebinarPrivateAttendanceRepository{newCrud(base, spec[models.WebinarPrivateAttendance]{
		table:  "webinar_private_attendances",
		label:  "webinar private attendance",
		joins:  joinMember,
		doc:    memberDoc(),
		sort:   map[string]string{"attendance_date": "t.attendance_date"},
		order:  "t.attendance_date DESC",
		search: []string{"u.fullname", "u.email", "p.title"},
		filters: map[string]string{
			"user_id":                   `m.user_id = $%d`,
			"webinar_private_id":        `t.webinar_private_id = $%d`,
			"webinar_private_member_id": `t.webinar_private_member_id = $%d`,
		},
		values: func(a models.WebinarPrivateAttendance) []column {
			return []column{
				{"webinar_private_member_id", a.WebinarPrivateMemberID}, {"webinar_private_id", a.WebinarPrivateID},
				{"is_attendance", a.IsAttendance}, {"attendance_date", a.AttendanceDate},
			}
		},
	})}
}

// Attend records a member's attendance of a session and its history entry.
// Access follows the batch the member paid for; the unique index on member and
// session refuses a second attendance.
func (r *WebinarPrivateAttendanceRepository) Attend(ctx context.Context, userID uuid.UUID, a models.WebinarPrivateAttendance) error {
	return lib.WithTransaction(ctx, r.DB, func(tx *sql.Tx) error {
		var memberID uuid.NullUUID
		err := tx.QueryRowContext(ctx, `
			SELECT m.id
			FROM webinar_privates p
			LEFT JOIN webinar_private_members m ON m.webinar_batch_id = p.webinar_batch_id
				AND m.user_id = $2 AND NOT m.is_alumni AND m.deleted_at IS NULL
			WHERE p.id = $1 AND p.is_active AND p.deleted_at IS NULL`,
			a.WebinarPrivateID, userID,
		).Scan(&memberID)
		if err != nil {
			return translateNotFound("webinar_privates", err)
		}
		if !memberID.Valid {
			return errAccess
		}

		a.WebinarPrivateMemberID = memberID.UUID
		if err := r.insert(ctx, tx, a); err != nil {
			return attendedTwice(err)
		}

		_, err = tx.ExecContext(ctx, `
			INSERT INTO webinar_log_attendances (user_id, attendance_at, type, webinar)
			SELECT $2, $3, '`+constant.AttendancePrivate+`', jsonb_build_object(
				'title', p.title, 'instructor', coalesce(iu.fullname, ''), 'category', coalesce(c.name, ''),
				'start_date', p.start_date, 'end_date', p.end_date)
			FROM webinar_privates p
			LEFT JOIN instructors i ON i.id = p.instructor_id
			LEFT JOIN users iu ON iu.id = i.user_id
			LEFT JOIN categories c ON c.id = p.category_id
			WHERE p.id = $1`,
			a.WebinarPrivateID, userID, a.AttendanceDate)
		return err
	})
}

// attendedTwice words the conflict of a second attendance for the member.
func attendedTwice(err error) error {
	var ae *apperr.Error
	if errors.As(err, &ae) && ae.Kind == apperr.KindConflict {
		return apperr.New(apperr.KindConflict, "you have already attended this webinar")
	}
	return err
}

// ByUserAndSlug returns the user's attendance of one session, or nil. A user
// outside the session's batch is refused.
func (r *WebinarPrivateAttendanceRepository) ByUserAndSlug(ctx context.Context, userID uuid.UUID, slug string) (*models.WebinarPrivateAttendance, error) {
	var member bool
	err := r.queryRowContext(ctx, `
		SELECT `+currentMember("p.webinar_batch_id")+`
		FROM webinar_privates p WHERE p.slug = $2 AND p.deleted_at IS NULL`, userID, slug).Scan(&member)
	if err != nil {
		return nil, translateNotFound("webinar_privates", err)
	}
	if !member {
		return nil, errAccess
	}
	return optional(r.first(ctx, `m.user_id = $1 AND p.slug = $2 AND p.deleted_at IS NULL`, "t.attendance_date DESC", userID, slug))
}

// WebinarPrivateEnrollRepository manages access to session recordings.
type WebinarPrivateEnrollRepository struct {
	Crud[models.WebinarPrivateEnroll]
}

func newWebinarPrivateEnrollRepository(base BaseRepository) WebinarPrivateEnrollRepository {
	return WebinarPrivateEnrollRepository{newCrud(base, spec[models.WebinarPrivateEnroll]{
		table:  "webinar_private_enrolls",
		label:  "webinar private enroll",
		joins:  joinMember,
		doc:    memberDoc(),
		sort:   map[string]string{"expires_at": "t.expires_at"},
		search: []string{"u.fullname", "u.email", "p.title"},
		filters: map[string]string{
			"webinar_private_id":        `t.webinar_private_id = $%d`,
			"webinar_private_member_id": `t.webinar_private_member_id = $%d`,
		},
		values: func(e models.WebinarPrivateEnroll) []column {
			return []column{
				{"webinar_private_member_id", e.WebinarPrivateMemberID}, {"webinar_private_id", e.WebinarPrivateID}, {"expires_at", e.ExpiresAt},
			}
		},
	})}
}
