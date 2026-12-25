package validator

import "testing"

func TestTypedRules(t *testing.T) {
	tests := []struct {
		name string
		rule func(*FieldValidator) *FieldValidator
		data any
		ok   bool
	}{
		{"absent passes", func(f *FieldValidator) *FieldValidator { return f.Integer(0) }, nil, true},
		{"whole", func(f *FieldValidator) *FieldValidator { return f.Integer(0) }, 10.0, true},
		{"fraction", func(f *FieldValidator) *FieldValidator { return f.Integer(0) }, 10.5, false},
		{"below min", func(f *FieldValidator) *FieldValidator { return f.Integer(0) }, -1.0, false},
		{"number as string", func(f *FieldValidator) *FieldValidator { return f.Integer(0) }, "10", false},
		{"uuid", (*FieldValidator).UUID, "673c0385-d8d3-4f6f-8c42-f53f5a16c234", true},
		{"not uuid", (*FieldValidator).UUID, "673c", false},
		{"js date", (*FieldValidator).Time, "2026-01-02T03:04:05.678Z", true},
		{"bare date", (*FieldValidator).Time, "2026-01-02", false},
		{"enum", func(f *FieldValidator) *FieldValidator { return f.OneOf("A", "B") }, "C", false},
		{"script url", (*FieldValidator).HTTPURL, "javascript:alert(1)", false},
		{"url", (*FieldValidator).HTTPURL, "https://example.com", true},
		{"empty array", func(f *FieldValidator) *FieldValidator { return f.Each("x", func(any) bool { return true }) }, []any{}, false},
		{"bad element", func(f *FieldValidator) *FieldValidator {
			return f.Each("x", func(i any) bool { return i == "a" })
		}, []any{"a", 1.0}, false},
	}
	for _, tt := range tests {
		v := NewMapValidator()
		tt.rule(v.Field("f"))
		if _, ok := v.Validate(map[string]any{"f": tt.data}); ok != tt.ok {
			t.Errorf("%s: ok = %v, want %v", tt.name, ok, tt.ok)
		}
	}
}
