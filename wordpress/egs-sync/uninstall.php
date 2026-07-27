<?php
/**
 * Uninstall handler — removes all plugin data.
 *
 * @package EGS_Sync
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

global $wpdb;
$table = $wpdb->prefix . 'egs_records';
$wpdb->query( "DROP TABLE IF EXISTS {$table}" ); // phpcs:ignore WordPress.DB

delete_option( 'egs_site_key' );
delete_option( 'egs_db_version' );
