package lib

import (
	"regexp"
	"strings"
)

var nonSlug = regexp.MustCompile(`[^a-z0-9]+`)

// Slugify turns a title into a URL segment of at most max characters, cut at a
// word when it can be. Characters outside a-z and 0-9 become separators, so a
// title without any yields "".
func Slugify(title string, max int) string {
	slug := strings.Trim(nonSlug.ReplaceAllString(strings.ToLower(title), "-"), "-")
	if len(slug) <= max {
		return slug
	}
	slug = slug[:max]
	if cut := strings.LastIndexByte(slug, '-'); cut > 0 {
		slug = slug[:cut]
	}
	return slug
}
