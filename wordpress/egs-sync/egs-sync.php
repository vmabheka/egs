<?php
/**
 * Plugin Name:       EGS School Sync — Online Dashboard
 * Plugin URI:        https://github.com/vmabheka/egs
 * Description:       Receives synced data from the Evergreen offline-first school desktop app and renders an online admin dashboard (students, teachers, attendance, grades, fees).
 * Version:           1.0.0
 * Author:            Evergreen School System
 * License:           GPL-2.0-or-later
 * Text Domain:       egs-sync
 *
 * @package EGS_Sync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'EGS_VERSION', '1.0.0' );
define( 'EGS_DB_VERSION', '1' );
define( 'EGS_PLUGIN_FILE', __FILE__ );
define( 'EGS_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'EGS_PLUGIN_URL', plugin_dir_url( __FILE__ ) );
define( 'EGS_REST_NAMESPACE', 'egs/v1' );

require_once EGS_PLUGIN_DIR . 'includes/class-egs-repository.php';
require_once EGS_PLUGIN_DIR . 'includes/class-egs-rest.php';
require_once EGS_PLUGIN_DIR . 'includes/class-egs-admin.php';

register_activation_hook( __FILE__, 'egs_activate' );
register_deactivation_hook( __FILE__, 'egs_deactivate' );

/**
 * Create the document store table and seed a default secret key.
 */
function egs_activate() {
	global $wpdb;
	$table      = $wpdb->prefix . 'egs_records';
	$charset    = $wpdb->get_charset_collate();
	$sql        = "CREATE TABLE {$table} (
		id varchar(64) NOT NULL,
		resource varchar(32) NOT NULL,
		data longtext NOT NULL,
		updated_at bigint(20) NOT NULL DEFAULT 0,
		deleted tinyint(1) NOT NULL DEFAULT 0,
		PRIMARY KEY  (resource, id),
		KEY resource_updated (resource, updated_at)
	) {$charset};";
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	dbDelta( $sql );
	update_option( 'egs_db_version', EGS_DB_VERSION );

	if ( ! get_option( 'egs_site_key' ) ) {
		update_option( 'egs_site_key', wp_generate_password( 32, false ) );
	}
}

function egs_deactivate() {
	// Keep data on deactivation; uninstall.php removes tables/options.
}

/**
 * Run schema migrations if the stored DB version is older.
 */
function egs_maybe_migrate() {
	if ( get_option( 'egs_db_version' ) !== EGS_DB_VERSION ) {
		egs_activate();
	}
}
add_action( 'plugins_loaded', 'egs_maybe_migrate' );

/**
 * Handle CORS preflight (OPTIONS) early so cross-origin requests from the
 * desktop app (which sends a custom X-EGS-Key header) are accepted.
 */
function egs_handle_preflight() {
	$method = isset( $_SERVER['REQUEST_METHOD'] ) ? $_SERVER['REQUEST_METHOD'] : '';
	$uri    = isset( $_SERVER['REQUEST_URI'] ) ? $_SERVER['REQUEST_URI'] : '';
	if ( 'OPTIONS' === $method && false !== strpos( $uri, '/wp-json/egs/v1' ) ) {
		header( 'Access-Control-Allow-Origin: *' );
		header( 'Access-Control-Allow-Methods: GET, POST, OPTIONS' );
		header( 'Access-Control-Allow-Headers: Content-Type, X-EGS-Key' );
		header( 'Access-Control-Max-Age: 86400' );
		http_response_code( 204 );
		exit;
	}
}
add_action( 'init', 'egs_handle_preflight', 1 );

/**
 * Attach permissive CORS headers to all EGS REST responses.
 */
function egs_cors_headers( $response, $server, $request ) {
	if ( false !== strpos( $request->get_route(), 'egs/v1' ) ) {
		$response->header( 'Access-Control-Allow-Origin', '*' );
		$response->header( 'Access-Control-Allow-Methods', 'GET, POST, OPTIONS' );
		$response->header( 'Access-Control-Allow-Headers', 'Content-Type, X-EGS-Key' );
	}
	return $response;
}
add_filter( 'rest_post_dispatch', 'egs_cors_headers', 10, 3 );

/* ----------------------------- Bootstrap ----------------------------- */
add_action( 'rest_api_init', array( 'EGS_REST', 'register_routes' ) );
add_action( 'admin_menu', array( 'EGS_Admin', 'register_menu' ) );
add_action( 'admin_enqueue_scripts', array( 'EGS_Admin', 'enqueue_assets' ) );
