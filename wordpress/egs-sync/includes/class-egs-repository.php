<?php
/**
 * Document-style repository mirroring the offline app + dev mock contract.
 *
 * @package EGS_Sync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class EGS_Repository {

	const RESOURCES = array( 'students', 'teachers', 'classes', 'attendance', 'grades', 'fees' );

	public static function table() {
		global $wpdb;
		return $wpdb->prefix . 'egs_records';
	}

	public static function now_ms() {
		return (int) round( microtime( true ) * 1000 );
	}

	public static function is_valid_resource( $resource ) {
		return in_array( $resource, self::RESOURCES, true );
	}

	public static function upsert( $resource, $record ) {
		global $wpdb;
		$table = self::table();
		if ( empty( $record['id'] ) ) {
			return false;
		}
		$id   = (string) $record['id'];
		$now  = isset( $record['updatedAt'] ) ? (int) $record['updatedAt'] : self::now_ms();
		$data = wp_json_encode( $record );
		$exists = $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$table} WHERE resource = %s AND id = %s", $resource, $id ) );
		if ( $exists ) {
			$wpdb->update(
				$table,
				array(
					'data'       => $data,
					'updated_at' => $now,
					'deleted'    => 0,
				),
				array(
					'resource' => $resource,
					'id'       => $id,
				)
			);
		} else {
			$wpdb->insert(
				$table,
				array(
					'resource'   => $resource,
					'id'         => $id,
					'data'       => $data,
					'updated_at' => $now,
					'deleted'    => 0,
				)
			);
		}
		return true;
	}

	public static function delete( $resource, $id ) {
		global $wpdb;
		$table  = self::table();
		$exists = $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$table} WHERE resource = %s AND id = %s", $resource, $id ) );
		$now    = self::now_ms();
		if ( $exists ) {
			$wpdb->update( $table, array( 'deleted' => 1, 'updated_at' => $now ), array( 'resource' => $resource, 'id' => $id ) );
		} else {
			$wpdb->insert(
				$table,
				array(
					'resource'   => $resource,
					'id'         => $id,
					'data'       => wp_json_encode( array( 'id' => $id, 'deleted' => true ) ),
					'updated_at' => $now,
					'deleted'    => 1,
				)
			);
		}
	}

	public static function all( $resource ) {
		global $wpdb;
		$table = self::table();
		$rows  = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT data FROM {$table} WHERE resource = %s AND deleted = 0 ORDER BY updated_at DESC",
				$resource
			)
		);
		$out = array();
		foreach ( $rows as $row ) {
			$decoded = json_decode( $row->data, true );
			if ( is_array( $decoded ) ) {
				$out[] = $decoded;
			}
		}
		return $out;
	}

	public static function changed_since( $resource, $since = 0 ) {
		global $wpdb;
		$table = self::table();
		$rows  = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT data, deleted, updated_at FROM {$table} WHERE resource = %s AND updated_at > %d ORDER BY updated_at ASC",
				$resource,
				$since
			)
		);
		$out = array();
		foreach ( $rows as $row ) {
			$decoded = json_decode( $row->data, true );
			if ( is_array( $decoded ) ) {
				$decoded['_deleted']  = (bool) $row->deleted;
				$decoded['updatedAt'] = (int) $row->updated_at;
				$out[] = $decoded;
			}
		}
		return $out;
	}

	public static function count( $resource ) {
		global $wpdb;
		$table = self::table();
		return (int) $wpdb->get_var(
			$wpdb->prepare( "SELECT COUNT(*) FROM {$table} WHERE resource = %s AND deleted = 0", $resource )
		);
	}

	public static function counts() {
		$out = array();
		foreach ( self::RESOURCES as $r ) {
			$out[ $r ] = self::count( $r );
		}
		return $out;
	}

	public static function recent( $resource, $limit = 5 ) {
		global $wpdb;
		$table = self::table();
		$rows  = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT data FROM {$table} WHERE resource = %s AND deleted = 0 ORDER BY updated_at DESC LIMIT %d",
				$resource,
				$limit
			)
		);
		$out = array();
		foreach ( $rows as $row ) {
			$decoded = json_decode( $row->data, true );
			if ( is_array( $decoded ) ) {
				$out[] = $decoded;
			}
		}
		return $out;
	}
}
