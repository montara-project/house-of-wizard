package main

import (
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"strings"

	authulamodels "github.com/Authula/authula/models"
	authulaservices "github.com/Authula/authula/services"
	"golang.org/x/crypto/argon2"
)

// legacyPasswordPlugin lets users imported from the previous system keep their
// password. That system stored argon2id hashes in the PHC format, which
// Authula's own service cannot read, so this replaces the service in the
// registry that the other plugins take it from. New hashes stay Authula's.
type legacyPasswordPlugin struct{}

func (legacyPasswordPlugin) Metadata() authulamodels.PluginMetadata {
	return authulamodels.PluginMetadata{
		ID: "legacy_password", Version: "1.0.0", Description: "Verifies argon2id hashes in the PHC format",
	}
}

// Config enables the plugin: Authula skips one without an enabled config.
func (legacyPasswordPlugin) Config() any {
	return struct {
		Enabled bool `json:"enabled" toml:"enabled"`
	}{Enabled: true}
}

func (legacyPasswordPlugin) Init(ctx *authulamodels.PluginContext) error {
	name := authulamodels.ServicePassword.String()
	builtIn, ok := ctx.ServiceRegistry.Get(name).(authulaservices.PasswordService)
	if !ok {
		return fmt.Errorf("%s is not registered", name)
	}
	ctx.ServiceRegistry.Register(name, legacyPasswords{builtIn})
	return nil
}

func (legacyPasswordPlugin) Close() error { return nil }

// legacyPasswords verifies PHC hashes and leaves the rest to the built-in
// service.
type legacyPasswords struct {
	authulaservices.PasswordService
}

func (p legacyPasswords) Verify(password, encoded string) bool {
	if strings.HasPrefix(encoded, "$argon2id$") {
		return verifyPHC(password, encoded)
	}
	return p.PasswordService.Verify(password, encoded)
}

// verifyPHC checks a password against
// "$argon2id$v=19$m=65536,t=3,p=4$<salt>$<hash>".
func verifyPHC(password, encoded string) bool {
	parts := strings.Split(encoded, "$")
	if len(parts) != 6 || parts[2] != fmt.Sprintf("v=%d", argon2.Version) {
		return false
	}
	var memory, passes uint32
	var threads uint8
	if _, err := fmt.Sscanf(parts[3], "m=%d,t=%d,p=%d", &memory, &passes, &threads); err != nil || passes == 0 || threads == 0 {
		return false
	}
	salt, err := base64.RawStdEncoding.DecodeString(parts[4])
	if err != nil {
		return false
	}
	want, err := base64.RawStdEncoding.DecodeString(parts[5])
	if err != nil || len(want) == 0 {
		return false
	}
	got := argon2.IDKey([]byte(password), salt, passes, memory, threads, uint32(len(want)))
	return subtle.ConstantTimeCompare(got, want) == 1
}
