package validator

import (
	"fmt"
	"math"
	"slices"
	"strings"
	"time"

	"github.com/google/uuid"
)

// typed registers a rule that a present value has to pass; an absent one is
// left to Required.
func (v *FieldValidator) typed(message string, ok func(data any) bool) *FieldValidator {
	v.registerRule(func(key string, data interface{}) (string, bool) {
		if data == nil || ok(data) {
			return "", true
		}
		return key + " " + message, false
	})
	return v
}

// Integer accepts whole numbers of at least min. JSON numbers decode to
// float64, so the bound also keeps the value exact.
func (v *FieldValidator) Integer(min int64) *FieldValidator {
	const maxExact = 1 << 53
	return v.typed(fmt.Sprintf("must be a whole number of at least %d", min), func(data any) bool {
		n, ok := data.(float64)
		return ok && n == math.Trunc(n) && n >= float64(min) && n <= maxExact
	})
}

func (v *FieldValidator) Bool() *FieldValidator {
	return v.typed("must be true or false", func(data any) bool {
		_, ok := data.(bool)
		return ok
	})
}

func (v *FieldValidator) UUID() *FieldValidator {
	return v.typed("must be a UUID", func(data any) bool {
		s, ok := data.(string)
		return ok && uuid.Validate(s) == nil
	})
}

// Time accepts an RFC 3339 timestamp, which is what Date.toJSON produces.
func (v *FieldValidator) Time() *FieldValidator {
	return v.typed("must be an RFC 3339 date and time", func(data any) bool {
		s, ok := data.(string)
		if !ok {
			return false
		}
		_, err := time.Parse(time.RFC3339, s)
		return err == nil
	})
}

func (v *FieldValidator) OneOf(values ...string) *FieldValidator {
	return v.typed("must be one of "+strings.Join(values, ", "), func(data any) bool {
		s, ok := data.(string)
		return ok && slices.Contains(values, s)
	})
}

func (v *FieldValidator) Object() *FieldValidator {
	return v.typed("must be an object", func(data any) bool {
		_, ok := data.(map[string]any)
		return ok
	})
}

// Each requires a non-empty array whose elements all pass ok.
func (v *FieldValidator) Each(message string, ok func(item any) bool) *FieldValidator {
	return v.typed(message, func(data any) bool {
		items, isArray := data.([]any)
		if !isArray || len(items) == 0 {
			return false
		}
		return !slices.ContainsFunc(items, func(item any) bool { return !ok(item) })
	})
}

// HTTPURL accepts an absolute http or https URL: these values end up in links,
// where a javascript: URL would run.
func (v *FieldValidator) HTTPURL() *FieldValidator {
	return v.typed("must be an http or https URL", func(data any) bool {
		s, ok := data.(string)
		return ok && (strings.HasPrefix(s, "https://") || strings.HasPrefix(s, "http://"))
	})
}
