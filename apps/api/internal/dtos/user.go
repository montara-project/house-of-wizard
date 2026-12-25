package dtos

import (
	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib/validator"
)

const (
	maxFullnameLen = 150
	maxTextLen     = 5000
	maxURLLen      = 2048
	emailPattern   = `^[^\s@]+@[^\s@]+\.[^\s@]+$`
	phonePattern   = `^\+?[0-9 ()-]{6,20}$`
	// passwordPattern matches the bounds of the email-password plugin, which
	// would refuse to sign in with anything outside them.
	passwordPattern = `(?s)^.{8,128}$`
)

type RoleBody struct {
	Name string `json:"name"`
}

func (dto RoleBody) Validate(v *validator.MapValidator) {
	v.Field("name").Required().String().MaxLen(maxNameLen)
}

// UserCreateBody is an account an admin opens for someone.
type UserCreateBody struct {
	Fullname string    `json:"fullname"`
	Email    string    `json:"email"`
	Password string    `json:"password"`
	RoleID   uuid.UUID `json:"role_id"`
}

func (dto UserCreateBody) Validate(v *validator.MapValidator) {
	v.Field("fullname").Required().String().MaxLen(maxFullnameLen)
	v.Field("email").Required().MaxLen(255).Regex(emailPattern)
	v.Field("password").Required().Regex(passwordPattern)
	v.Field("role_id").Required().UUID()
}

type UserUpdateBody struct {
	Fullname  string    `json:"fullname"`
	RoleID    uuid.UUID `json:"role_id"`
	IsActive  bool      `json:"is_active"`
	IsBlocked bool      `json:"is_blocked"`
}

func (dto UserUpdateBody) Validate(v *validator.MapValidator) {
	v.Field("fullname").Required().String().MaxLen(maxFullnameLen)
	v.Field("role_id").Required().UUID()
	v.Field("is_active").Required().Bool()
	v.Field("is_blocked").Required().Bool()
}

// ProfileBody is what users change about themselves.
type ProfileBody struct {
	Fullname string  `json:"fullname"`
	Phone    *string `json:"phone"`
	Address  *string `json:"address"`
}

func (dto ProfileBody) Validate(v *validator.MapValidator) {
	v.Field("fullname").Required().String().MaxLen(maxFullnameLen)
	v.Field("phone").Regex(phonePattern)
	v.Field("address").String().MaxLen(500)
}

type ChangePasswordBody struct {
	OldPassword string `json:"old_password"`
	Password    string `json:"password"`
}

func (dto ChangePasswordBody) Validate(v *validator.MapValidator) {
	v.Field("old_password").Required().String().MaxLen(128)
	v.Field("password").Required().Regex(passwordPattern)
}
