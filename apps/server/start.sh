#!/bin/sh
set -eu

npx prisma migrate deploy --schema prisma/schema.prisma

if [ "${SEED_ADMIN_ON_DEPLOY:-false}" = "true" ]; then
  node dist/scripts/ensureAdmin.js
fi

exec node dist/index.js
