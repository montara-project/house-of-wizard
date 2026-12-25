package models

import (
	"time"

	"github.com/google/uuid"
)

// User mirrors the Authula user of the same id (see migration 000002) and
// adds the profile, the account state and the role (000004). Fullname, email
// and image belong to Authula and change through it.
type User struct {
	Base
	SoftDelete
	Fullname      string     `db:"fullname" json:"fullname"`
	Email         *string    `db:"email" json:"email"`
	Image         *string    `db:"image" json:"image"`
	Phone         *string    `db:"phone" json:"phone"`
	Address       *string    `db:"address" json:"address"`
	WalletAddress *string    `db:"wallet_address" json:"wallet_address"`
	IsActive      bool       `db:"is_active" json:"is_active"`
	IsBlocked     bool       `db:"is_blocked" json:"is_blocked"`
	RoleID        uuid.UUID  `db:"role_id" json:"role_id"`
	UploadID      *uuid.UUID `db:"upload_id" json:"upload_id"`
	Role          *Role      `db:"-" json:"role,omitempty"`
}

// UserRef is the part of a user that other resources embed.
type UserRef struct {
	ID       uuid.UUID `json:"id"`
	Fullname string    `json:"fullname"`
	Email    *string   `json:"email,omitempty"`
}

type Role struct {
	Base
	SoftDelete
	Name string `db:"name" json:"name"`
}

// Session is one of Authula's sessions, without its token.
type Session struct {
	ID        uuid.UUID `json:"id"`
	CreatedAt time.Time `json:"created_at"`
	ExpiresAt time.Time `json:"expires_at"`
	IPAddress *string   `json:"ip_address"`
	UserAgent *string   `json:"user_agent"`
}

// AccountProvider is one way a user signs in, without its credentials.
type AccountProvider struct {
	ID        uuid.UUID `json:"id"`
	CreatedAt time.Time `json:"created_at"`
	Provider  string    `json:"provider"`
}
