# syntax=docker/dockerfile:1
# File: Dockerfile
# Purpose: Production multi-stage image for JusticeHammer-BD on Railway.
#          Stage 1 builds Bootstrap 5, Bootstrap Icons, and Chart.js assets for PHP.
#          Stage 2 runs PHP 8.2 + Apache serving only public/ on Railway's PORT.

FROM node:22-alpine AS asset-builder
WORKDIR /build
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY scripts/build_php_assets.mjs ./scripts/build_php_assets.mjs
RUN node scripts/build_php_assets.mjs

FROM php:8.2-apache AS runtime

# Install PostgreSQL & mbstring libraries, compile required PHP 8 extensions, and verify
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 libpq-dev libonig5 libonig-dev \
    && apt-mark manual libpq5 libonig5 \
    && docker-php-ext-install -j"$(nproc)" pdo pdo_pgsql pgsql mbstring opcache \
    && php -r "foreach (['pdo_pgsql','pgsql','fileinfo','mbstring','openssl','session','json'] as \$e) { if (!extension_loaded(\$e)) { fwrite(STDERR, \"Missing extension: \$e\n\"); exit(1); } }" \
    && apt-get purge -y --auto-remove libpq-dev libonig-dev \
    && rm -rf /var/lib/apt/lists/*

# Enable Apache modules and configure DocumentRoot = /var/www/html/public
RUN a2enmod rewrite headers \
    && echo "ServerName localhost" >> /etc/apache2/apache2.conf

COPY docker/php-production.ini /usr/local/etc/php/conf.d/justicehammer.ini
COPY docker/apache-vhost.conf /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

# Copy PHP backend, SQL schema/routines/queries/seed, and public web root
COPY api ./api
COPY includes ./includes
COPY public ./public
COPY queries ./queries
COPY routines ./routines
COPY schema ./schema
COPY scripts ./scripts
COPY seed ./seed
COPY storage ./storage

# Copy freshly built frontend vendor assets required by public/index.php
COPY --from=asset-builder /build/public/vendor ./public/vendor

# Install startup script (runs php scripts/migrate.php before starting Apache)
COPY docker/start.sh /usr/local/bin/jh-start.sh
RUN sed -i 's/\r$//' /usr/local/bin/jh-start.sh \
    && chmod +x /usr/local/bin/jh-start.sh \
    && mkdir -p /var/www/html/storage/evidence \
    && chown -R root:www-data /var/www/html \
    && chmod -R 750 /var/www/html/api /var/www/html/includes /var/www/html/queries /var/www/html/routines /var/www/html/schema /var/www/html/scripts /var/www/html/seed \
    && chown -R www-data:www-data /var/www/html/storage \
    && chmod 750 /var/www/html/storage /var/www/html/storage/evidence

EXPOSE 8080

CMD ["/usr/local/bin/jh-start.sh"]
