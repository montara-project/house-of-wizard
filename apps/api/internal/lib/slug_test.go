package lib

import "testing"

func TestSlugify(t *testing.T) {
	for title, want := range map[string]string{
		"Intro to Web3!":        "intro-to-web3",
		"  --Dune & SQL-- ":     "dune-sql",
		"数据":                    "",
		"one two three four":    "one-two-three",
		"abcdefghijklmnopqrstu": "abcdefghijklmno",
	} {
		if got := Slugify(title, 15); got != want {
			t.Errorf("Slugify(%q) = %q, want %q", title, got, want)
		}
	}
}
