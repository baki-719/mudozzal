#!/bin/bash
timeout 3 ./node_modules/.bin/tsx scraper.ts --help 2>&1
exit_code=$?
echo ""
echo "Exit code: $exit_code"
exit $exit_code
