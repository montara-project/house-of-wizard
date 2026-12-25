package handlers

import (
	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/dtos"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
)

// Resources that need nothing beyond the shared endpoints.

type (
	categories     = crud[models.Category, dtos.CategoryBody]
	webinarEnrolls = crud[models.WebinarEnroll, dtos.WebinarEnrollBody]
	privateMembers = crud[models.WebinarPrivateMember, dtos.WebinarPrivateMemberBody]
	privateEnrolls = crud[models.WebinarPrivateEnroll, dtos.WebinarPrivateEnrollBody]
	instructors    = crud[models.Instructor, dtos.InstructorBody]
)

func newCategories(app *app.Application) *categories {
	return &categories{
		name: "category",
		repo: &app.Repositories.Category,
		model: func(base models.Base, b dtos.CategoryBody) (models.Category, error) {
			return models.Category{Base: base, Name: b.Name}, nil
		},
	}
}

func newInstructors(app *app.Application) *instructors {
	return &instructors{
		name:    "instructor",
		repo:    &app.Repositories.Instructor,
		filters: map[string]filter{"status": byText, "webinar_batch_id": byUUID},
		model: func(base models.Base, b dtos.InstructorBody) (models.Instructor, error) {
			return models.Instructor{
				Base: base, UserID: b.UserID, Status: b.Status, Bio: b.Bio, Image: b.Image,
				IsActive: b.IsActive, IsVerified: b.IsVerified,
				Balance: b.Balance, TotalWithdraw: b.TotalWithdraw, TotalWithdrawFee: b.TotalWithdrawFee,
			}, nil
		},
	}
}

func newWebinarEnrolls(app *app.Application) *webinarEnrolls {
	return &webinarEnrolls{
		name:    "webinar enroll",
		repo:    &app.Repositories.WebinarEnroll,
		filters: map[string]filter{"user_id": byUUID, "webinar_id": byUUID},
		model: func(base models.Base, b dtos.WebinarEnrollBody) (models.WebinarEnroll, error) {
			return models.WebinarEnroll{Base: base, UserID: b.UserID, WebinarID: b.WebinarID, ExpiredAt: b.ExpiredAt}, nil
		},
	}
}

func newPrivateMembers(app *app.Application) *privateMembers {
	return &privateMembers{
		name:    "member",
		repo:    &app.Repositories.WebinarPrivateMember,
		filters: map[string]filter{"user_id": byUUID, "webinar_batch_id": byUUID},
		model: func(base models.Base, b dtos.WebinarPrivateMemberBody) (m models.WebinarPrivateMember, err error) {
			if b.EndDate != nil {
				err = checkPeriod(b.StartDate, *b.EndDate)
			}
			return models.WebinarPrivateMember{
				Base: base, UserID: b.UserID, WebinarBatchID: b.WebinarBatchID, WebinarPrivateID: b.WebinarPrivateID,
				CertificateURL: b.CertificateURL, StartDate: b.StartDate, EndDate: b.EndDate, IsAlumni: b.IsAlumni,
			}, err
		},
	}
}

func newPrivateEnrolls(app *app.Application) *privateEnrolls {
	return &privateEnrolls{
		name:    "webinar private enroll",
		repo:    &app.Repositories.WebinarPrivateEnroll,
		filters: map[string]filter{"webinar_private_id": byUUID, "webinar_private_member_id": byUUID},
		model: func(base models.Base, b dtos.WebinarPrivateEnrollBody) (models.WebinarPrivateEnroll, error) {
			return models.WebinarPrivateEnroll{
				Base: base, WebinarPrivateMemberID: b.WebinarPrivateMemberID, WebinarPrivateID: b.WebinarPrivateID, ExpiresAt: b.ExpiresAt,
			}, nil
		},
	}
}

// chainOr returns the default chain for a body that names none.
func chainOr(id string) string {
	if id == "" {
		return constant.DefaultChainID
	}
	return id
}
