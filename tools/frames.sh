#!/bin/sh
# SMESH METRO - tools/frames.sh
# Re-takes every frame in docs/evidence/shots in one pass, so the appendix of
# 01_Report.pdf is a command instead of a claim.
#
#   node tools/serve.cjs &                                  # the site on 8123
#   chrome --headless=new --remote-debugging-port=9222 --user-data-dir=%TEMP%/smetro-shot
#   sh tools/frames.sh
#
# One line per frame, in the order of docs/evidence/frames.md. There is no 06:
# the number was skipped when the descent was re-shot in the day palette.
#
# The scroll numbers are not guesses. The descent is 5510 px of travel at a
# 1500x950 viewport and starts 926 px down the page, so a depth of --p metres/24
# is scroll = 926 + (metres / 24) * 5510. That is how -1 m, -6 m, -10 m, -15 m and
# -24 m became 1156, 2304, 3222, 4370 and 6436. shots.cjs prints the depth it
# landed on, so re-derive them after any change to .descent height:
#   node tools/shots.cjs --out=chk.png --dir=/tmp --scroll=3222
#   ... at 3222 px, p 42, -10 m
#
# --lang is what keeps the appendix in Kazakh: the profile would otherwise
# remember whatever the last frame clicked. --script is for the frames that are
# only true after a click, and --after gives that click time to settle.
#
# Each frame is taken with the tab in the foreground, and the tool refuses to write a
# depth frame whose descent never repainted, so a throttled run stops rather than
# exporting a picture of the street under a minus-ten-metre caption.
cd "$(dirname "$0")/.." || exit 1

S="node tools/shots.cjs"

$S --out=01_street.png --theme=night --scroll=0
$S --out=02_entrance.png --theme=night --scroll=1156
$S --out=03_well.png --theme=night --scroll=2304
$S --out=04_escalator.png --theme=night --scroll=4370
$S --out=05_concourse.png --theme=night --scroll=6436
$S --out=07_board.png --theme=night --script='document.querySelector("#board").scrollIntoView({block:"center",behavior:"instant"})' --after=700
$S --out=08_cards.png --theme=night --script='document.querySelector("#lines").closest("section").scrollIntoView({block:"start",behavior:"instant"})' --after=700
$S --page=education.html --out=09_ride_open.png --theme=day --script='document.getElementById("nextBtn").click()' --after=4600
$S --page=projects.html --out=10_ride_card.png --theme=night
$S --page='projects.html#L3-04' --out=11_ride_deep_link.png --theme=night
$S --out=12_night_map.png --theme=night --script='document.querySelector("#network").scrollIntoView({block:"center",behavior:"instant"})' --after=700
$S --page=projects.html --out=13_list_view.png --theme=day --script='document.getElementById("listBtn").click()' --after=700
$S --out=14_phone_hero.png --w=390 --h=844 --theme=day
$S --out=15_phone_nav.png --w=390 --h=844 --theme=day --script='document.getElementById("menuBtn").click()' --after=500
$S --page=contact.html --out=16_contact_errors.png --theme=day --script='document.querySelector("#cform button[type=submit]").click()' --after=600
$S --page=privacy.html --out=17_privacy.png --theme=day
$S --page=404.html --out=18_404.png --theme=day
$S --page=education.html --out=19_en_line.png --theme=day --lang=en --script='document.querySelector("#langs [data-lang=en]").click()' --after=900
$S --page=education.html --out=20_ride_moving.png --theme=day --script='document.getElementById("nextBtn").click()' --after=1400
$S --out=21_entrance_day.png --theme=day --scroll=1615
$S --out=22_stairs_day.png --theme=day --scroll=3222
$S --out=23_escalator_day.png --theme=day --scroll=4828
$S --out=24_concourse_day.png --theme=day --scroll=6436
$S --out=25_map_day.png --theme=day --script='document.querySelector("#network").scrollIntoView({block:"center",behavior:"instant"})' --after=700
$S --out=26_nodict_release.png --theme=day --block='*/locales/*'
$S --page=projects.html --out=27_nodict_line.png --theme=day --block='*/locales/*'
# 28 and 29 are the two phone frames from the last quality pass: the escalator
# assembled out of one object instead of two, and the ticket strip no longer
# covering the first field of the contact form. The descent is 5510 px of travel
# at a 950 px viewport and a different span at 844, so frame 28 asks the page for
# 62 percent of its own travel instead of a pixel number copied from desktop.
$S --out=28_phone_escalator.png --w=390 --h=844 --theme=day --script='const w=document.querySelector(".descent");const s=window.scrollY+w.getBoundingClientRect().top;window.scrollTo({top:s+(w.offsetHeight-window.innerHeight)*0.62,behavior:"instant"})' --after=900
$S --page=contact.html --out=29_phone_form.png --w=390 --h=844 --theme=day --scroll=0
# 30 and 31 crop the header row itself, because the complaint about the last pass
# was air between buttons and a full-page frame shrinks a 14 pixel gap into noise.
# A 250 px tall viewport keeps the whole bar and nothing under it.
$S --out=30_header_air.png --w=1500 --h=250 --theme=day --scroll=0
$S --out=31_header_phone.png --w=390 --h=250 --theme=day --scroll=0
# 32 is the new staircase beat, shot at night because the night set is the one the
# descent was re-shot in. -10 m is where the flight carries full ink.
$S --out=32_stairs_night.png --theme=night --scroll=3222
