#!/bin/sh
# macOS only: spoken birthdays from the system voices, for tests/speech-test.html. Writes tests/speech-audio/ (not kept in git).
cd "$(dirname "$0")"; mkdir -p speech-audio; cd speech-audio; printf '[' > list.json; n=0; first=1
add(){ # lang voice want text
  n=$((n+1)); f="$1-$n"
  say -v "$2" -o "$f.aiff" "$4" && afconvert -f WAVE -d LEI16@16000 "$f.aiff" "$f.wav" && rm "$f.aiff"
  [ $first = 1 ] || printf ',' >> list.json; first=0
  printf '{"lang":"%s","want":"%s","file":"%s.wav"}' "$1" "$3" "$f" >> list.json
}
EN="${EN_VOICE:-Samantha}"; ZH="${ZH_VOICE:-Tingting}"; YUE="${YUE_VOICE:-Sinji}"
add en "$EN" 1995-3-12 "March twelfth, nineteen ninety five"
add en "$EN" 2003-6-23 "My birthday is June twenty third, two thousand three"
add en "$EN" 1988-5-5 "The fifth of May, nineteen eighty eight"
add en "$EN" 1990-12-25 "December twenty fifth, nineteen ninety"
add en "$EN" 1976-10-1 "I was born on October first, nineteen seventy six"
add en "$EN" 2010-1-31 "January thirty first, twenty ten"
add zh "$ZH" 1995-3-12 "一九九五年三月十二号"
add zh "$ZH" 2003-6-23 "我的生日是二零零三年六月二十三号"
add zh "$ZH" 1988-5-5 "八八年五月五号"
add zh "$ZH" 1990-12-25 "一九九零年十二月二十五日"
add zh "$ZH" 1976-10-1 "我是一九七六年十月一号出生的"
add zh "$ZH" 2010-1-31 "二零一零年一月三十一号"
add yue "$YUE" 1995-3-12 "一九九五年三月十二號"
add yue "$YUE" 2003-6-23 "我嘅生日係二零零三年六月廿三號"
add yue "$YUE" 1988-5-5 "八八年五月五號"
add yue "$YUE" 1990-12-25 "一九九零年十二月二十五號"
add yue "$YUE" 1976-10-1 "我係一九七六年十月一號出世㗎"
add yue "$YUE" 2010-1-31 "二零一零年一月三十一號"
printf ']' >> list.json; ls | wc -l
