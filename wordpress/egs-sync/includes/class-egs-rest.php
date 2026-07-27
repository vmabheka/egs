<?php
/**
 * REST endpoints that mirror the offline app + dev mock contract.
 *
 *   POST /wp-json/egs/v1/sync          { changes: [...] }
 *   GET  /wp-json/egs/v1/sync/pull?since=<ms>
 *   GET  /wp-json/egs/v1/sync/status
 *
 * All routes are protected by the X-EGS-Key header (Settings → EGS → Settings).
 *
 * @package EGS_Sync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class EGS_REST {

	public static function register_routes() {
		register_rest_route(
			EGS_REST_NAMESPACE,
			'/sync',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'handle_sync' ),
				'permission_callback' => array( __CLASS__, 'permission' ),
			)
		);

		register_rest_route(
			EGS_REST_NAMESPACE,
			'/sync/pull',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'handle_pull' ),
				'permission_callback' => array( __CLASS__, 'permission' ),
			)
		);

		register_rest_route(
			EGS_REST_NAMESPACE,
			'/sync/status',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'handle_status' ),
				'permission_callback' => array( __CLASS__, 'permission' ),
			)
		);
	}

	/**
	 * Authorize using the shared secret in the X-EGS-Key header.
	 */
	public static function permission( $request ) {
		$key    = $request->get_header( 'x_egs_key' );
		if ( ! $key ) {
			$key = $request->get_header( 'x-egs-key' );
		}
		$stored = get_option( 'egs_site_key' );
		if ( ! $stored ) {
			return new WP_Error( 'egs_no_key', __( 'No site key configured. Set one in EGS → Settings.', 'egs-sync' ), array( 'status' => 500 ) );
		}
		if ( ! $key || ! hash_equals( $stored, (string) $key ) ) {
			return new WP_Error( 'egs_unauthorized', __( 'Invalid or missing site key.', 'egs-sync' ), array( 'status' => 401 ) );
		}
		return true;
	}

	public static function handle_sync( $request ) {
		$body    = $request->get_json_params();
		$changes = isset( $body['changes'] ) && is_array( $body['changes'] ) ? $body['changes'] : array();
		$applied = 0;
		$failed  = 0;
		$now     = EGS_Repository::now_ms();

		foreach ( $changes as $change ) {
			$resource = isset( $change['resource'] ) ? $change['resource'] : '';
			if ( ! EGS_Repository::is_valid_resource( $resource ) ) {
				$failed++;
				continue;
			}
			$op = isset( $change['op'] ) ? $change['op'] : 'put';
			if ( 'delete' === $op ) {
				EGS_Repository::delete( $resource, isset( $change['recordId'] ) ? $change['recordId'] : '' );
			} elseif ( isset( $change['payload']['id'] ) ) {
				EGS_Repository::upsert( $resource, $change['payload'] );
			} else {
				$failed++;
				continue;
			}
			$applied++;
		}

		return rest_ensure_response(
			array(
				'ok'        => true,
				'applied'   => $applied,
				'failed'    => $failed,
				'received'  => count( $changes ),
				'syncedAt'  => $now,
				'serverTime'=> $now,
			)
		);
	}

	public static function handle_pull( $request ) {
		$since = (int) $request->get_param( 'since' );
		$resources = array();
		foreach ( EGS_Repository::RESOURCES as $r ) {
			$resources[ $r ] = EGS_Repository::changed_since( $r, $since );
		}
		return rest_ensure_response(
			array(
				'resources'  => $resources,
				'serverTime' => EGS_Repository::now_ms(),
			)
		);
	}

	public static function handle_status( $request ) {
		return rest_ensure_response(
			array(
				'counts'        => EGS_Repository::counts(),
				'recentStudents'=> EGS_Repository::recent( 'students', 5 ),
				'serverTime'    => EGS_Repository::now_ms(),
			)
		);
	}
}
