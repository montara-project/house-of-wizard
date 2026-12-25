package constant

import "github.com/google/uuid"

// Ids of the built-in roles, inserted by migration 000004.
var (
	RoleSuperAdminID = uuid.MustParse("673c0385-d8d3-4f6f-8c42-f53f5a16c234")
	RoleAdminID      = uuid.MustParse("61b9e035-9289-48e0-9b2f-7ac2f7348266")
	RoleUserID       = uuid.MustParse("2dff426e-82ae-458c-91fd-0d4123038a06")
	RoleInstructorID = uuid.MustParse("334f369e-2ab1-434e-8f9b-f9c57c89ec87")
)

// IsAdminRole reports whether a role may use the admin endpoints.
func IsAdminRole(id uuid.UUID) bool {
	return id == RoleSuperAdminID || id == RoleAdminID
}

// IsBuiltInRole reports whether the code depends on a role, so it must not be
// renamed or removed.
func IsBuiltInRole(id uuid.UUID) bool {
	return IsAdminRole(id) || id == RoleUserID || id == RoleInstructorID
}
