#!/bin/sh
# Apply migrations and seed the fictional demo data on first start, then serve.
set -e
node db-bootstrap.cjs
exec node server.js
