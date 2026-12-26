FROM php:8.2-fpm-alpine

# Dépendances système + extensions PHP
RUN apk add --no-cache nginx curl zip unzip git \
    curl-dev icu-dev libxml2-dev oniguruma-dev libzip-dev \
    libpng-dev libjpeg-turbo-dev freetype-dev postgresql-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install curl dom gd intl mbstring pdo_mysql pdo_pgsql xml zip

# Installer Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Copier les fichiers
COPY . .

# Installer les dépendances
RUN composer install --optimize-autoloader --no-dev

# Permissions cache Laravel
RUN mkdir -p bootstrap/cache \
    && chown -R www-data:www-data bootstrap/cache

# Config Nginx
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 10000

CMD ["sh", "-c", "\
    mkdir -p /tmp/factureapi-storage/framework/sessions \
    /tmp/factureapi-storage/framework/cache \
    /tmp/factureapi-storage/framework/views \
    /tmp/factureapi-storage/logs \
    /tmp/factureapi-storage/app/temp/invoices \
    && chown -R www-data:www-data /tmp/factureapi-storage \
    && php artisan config:clear \
    && php artisan config:cache \
    && php artisan migrate --force \
    && php artisan db:seed --force \
    && php artisan storage:link --force \
    && (php artisan schedule:work > /proc/1/fd/1 2>&1 &) \
    && php-fpm -D \
    && nginx -g 'daemon off;'"]
