<?php
/**
 * File: includes/query_loader.php
 * Purpose: Safely load named handwritten SQL statements from queries/*.sql.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

function load_sql_query(string $name): string
{
    if (!preg_match('/^[a-z0-9_]+$/', $name)) {
        throw new InvalidArgumentException('Invalid SQL query identifier.');
    }

    $path = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'queries' . DIRECTORY_SEPARATOR . $name . '.sql';
    if (!is_file($path)) {
        throw new RuntimeException("SQL query file not found: {$name}.sql");
    }

    $sql = file_get_contents($path);
    if ($sql === false) {
        throw new RuntimeException("Failed to read SQL query: {$name}.sql");
    }

    return $sql;
}
