package main

import "testing"

// legacyHash is "legacy-password" as Node's argon2 stores it.
const legacyHash = "$argon2id$v=19$m=65536,t=3,p=4$MDEyMzQ1Njc4OWFiY2RlZg$zeGpV/tvG65Bx16frXgRhnzfWP5cDmHoSTANsCvlxtM"

type refuseAll struct{}

func (refuseAll) Hash(string) (string, error)   { return "", nil }
func (refuseAll) Verify(_, encoded string) bool { return encoded == "built-in" }

func TestLegacyPasswords(t *testing.T) {
	p := legacyPasswords{refuseAll{}}
	for _, tt := range []struct {
		password, encoded string
		want              bool
	}{
		{"legacy-password", legacyHash, true},
		{"wrong-password", legacyHash, false},
		{"legacy-password", legacyHash[:len(legacyHash)-4], false},
		{"legacy-password", "$argon2id$v=19$m=65536,t=0,p=0$c2FsdA$aGFzaA", false},
		{"legacy-password", "$argon2id$", false},
		{"anything", "built-in", true},
	} {
		if got := p.Verify(tt.password, tt.encoded); got != tt.want {
			t.Errorf("Verify(%q, %q) = %v, want %v", tt.password, tt.encoded, got, tt.want)
		}
	}
}
