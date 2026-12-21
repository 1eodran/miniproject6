#!/bin/bash
for i in {1..10}; do
  if curl -s -o /dev/null http://localhost:8080/; then
    exit 0
  fi
  sleep 3
done
exit 1
