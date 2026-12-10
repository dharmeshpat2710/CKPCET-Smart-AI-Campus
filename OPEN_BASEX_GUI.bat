@echo off
title BaseX XML Database GUI
cd /d "C:\Users\Admin\basex"
start "" "C:\Program Files\Microsoft\jdk-21.0.12.101-hotspot\bin\javaw.exe" -jar "C:\Users\Admin\basex\BaseX.jar" "C:\Users\Admin\basex\gtu_question_bank.xml"
exit
