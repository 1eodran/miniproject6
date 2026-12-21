#!/bin/bash
PID=$(pgrep -f 'app.jar')
if [ -n "$PID" ]; then
  kill "$PID"
  sleep 3
fi
