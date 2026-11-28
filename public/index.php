<?php
/**
 * File: public/index.php
 * Purpose: Web root entry point for JusticeHammer-BD serving the Bootstrap 5
 *          application shell and injecting a per-session CSRF token.
 * Author: [Your Name / DIU ID]
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/includes/security.php';

send_security_headers();
$csrfToken = get_csrf_token();
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="csrf-token" content="<?php echo htmlspecialchars($csrfToken, ENT_QUOTES, 'UTF-8'); ?>" />
    <title>JusticeHammer-BD | Case Reporting &amp; Legal Assistance</title>
    <meta name="description" content="JusticeHammer-BD centralized case reporting and legal assistance platform for Bangladesh." />
    <link rel="stylesheet" href="./vendor/bootstrap/bootstrap.min.css" />
    <link rel="stylesheet" href="./vendor/bootstrap-icons/bootstrap-icons.min.css" />
    <link rel="stylesheet" href="./assets/css/app.css" />
  </head>
  <body>
    <div id="appRoot">
      <div class="container py-5 text-center text-secondary small">
        Loading JusticeHammer-BD...
      </div>
    </div>

    <script src="./vendor/bootstrap/bootstrap.bundle.min.js"></script>
    <script src="./vendor/chartjs/chart.umd.min.js"></script>
    <script type="module" src="./assets/js/app.js"></script>
  </body>
</html>
