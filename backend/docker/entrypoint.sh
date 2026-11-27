#!/bin/sh
set -e

# Render binds services to $PORT (usually 10000)
PORT=${PORT:-80}

echo "Configuring Apache to listen on port ${PORT}..."
sed -i "s/:80/:${PORT}/g" /etc/apache2/sites-available/000-default.conf
sed -i "s/Listen 80/Listen ${PORT}/g" /etc/apache2/ports.conf

# Ensure required storage directories exist and are writable
mkdir -p /var/www/html/storage/framework/cache/data \
         /var/www/html/storage/framework/sessions \
         /var/www/html/storage/framework/views \
         /var/www/html/storage/logs
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

# Create public storage symlink if not present
php artisan storage:link || true

# Cache configuration, routes, and views using runtime environment variables
echo "Optimizing Laravel for production..."
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Execute database migrations if database connection is available
echo "Running database migrations..."
php artisan migrate --force || echo "Warning: Migration failed or database not reachable yet. Proceeding with startup."

# Optionally run database seeders on first deploy when RUN_SEEDER=true
if [ "${RUN_SEEDER}" = "true" ]; then
    echo "RUN_SEEDER=true detected. Running database seeders..."
    php artisan db:seed --force || echo "Warning: Database seeding failed."
fi

echo "Starting Apache on port ${PORT}..."
exec apache2-foreground

