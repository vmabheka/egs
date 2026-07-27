<?php
/**
 * Admin menu, settings and the online dashboard rendering.
 *
 * @package EGS_Sync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class EGS_Admin {

	public static function register_menu() {
		add_menu_page(
			__( 'EGS Dashboard', 'egs-sync' ),
			__( 'EGS', 'egs-sync' ),
			'manage_options',
			'egs-dashboard',
			array( __CLASS__, 'render_dashboard' ),
			'dashicons-welcome-learn-more',
			26
		);

		$pages = array(
			'egs-dashboard'   => array( __( 'Dashboard', 'egs-sync' ), 'render_dashboard' ),
			'egs-students'    => array( __( 'Students', 'egs-sync' ), 'render_students' ),
			'egs-teachers'    => array( __( 'Teachers', 'egs-sync' ), 'render_teachers' ),
			'egs-classes'     => array( __( 'Classes', 'egs-sync' ), 'render_classes' ),
			'egs-attendance'  => array( __( 'Attendance', 'egs-sync' ), 'render_attendance' ),
			'egs-grades'      => array( __( 'Grades', 'egs-sync' ), 'render_grades' ),
			'egs-fees'        => array( __( 'Fees', 'egs-sync' ), 'render_fees' ),
			'egs-settings'    => array( __( 'Settings', 'egs-sync' ), 'render_settings' ),
		);
		foreach ( $pages as $slug => $info ) {
			add_submenu_page(
				'egs-dashboard',
				$info[0],
				$info[0],
				'manage_options',
				$slug,
				array( __CLASS__, $info[1] )
			);
		}
	}

	public static function enqueue_assets( $hook ) {
		if ( false === strpos( $hook, 'egs-' ) ) {
			return;
		}
		wp_enqueue_style( 'egs-admin', EGS_PLUGIN_URL . 'assets/css/admin.css', array(), EGS_VERSION );

		$screen = str_replace( 'toplevel_page_', '', $hook );
		$screen = str_replace( 'egs_page_', '', $screen );
		if ( 'egs-dashboard' === $screen ) {
			wp_enqueue_script( 'chartjs', 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js', array(), '4.4.1', true );
			wp_enqueue_script( 'egs-dashboard', EGS_PLUGIN_URL . 'assets/js/admin.js', array( 'chartjs' ), EGS_VERSION, true );
		}
	}

	/* ----------------------------- Settings ----------------------------- */
	public static function render_settings() {
		if ( isset( $_POST['egs_save_settings'] ) && check_admin_referer( 'egs_settings' ) && current_user_can( 'manage_options' ) ) {
			$key = isset( $_POST['egs_site_key'] ) ? sanitize_text_field( wp_unslash( $_POST['egs_site_key'] ) ) : '';
			if ( '' === $key ) {
				$key = wp_generate_password( 32, false );
			}
			update_option( 'egs_site_key', $key );
			echo '<div class="egs-notice egs-notice-success">Settings saved.</div>';
		}
		$key     = get_option( 'egs_site_key' );
		$base    = rest_url( EGS_REST_NAMESPACE );
		$counts  = EGS_Repository::counts();
		?>
		<div class="wrap egs-wrap">
			<h1 class="egs-title">EGS · Settings</h1>
			<div class="egs-grid egs-grid-2">
				<div class="egs-card">
					<h2>Sync connection</h2>
					<p class="egs-muted">Enter these into the offline desktop app under <strong>Settings → Online dashboard</strong>.</p>
					<form method="post">
						<?php wp_nonce_field( 'egs_settings' ); ?>
						<label class="egs-field">
							<span>Secret site key <span class="egs-req">*</span></span>
							<input type="text" name="egs_site_key" value="<?php echo esc_attr( $key ); ?>" class="regular-text" />
						</label>
						<p class="egs-muted">Leave blank and save to generate a fresh key. This key authorizes the desktop app to sync.</p>
						<p><button class="button button-primary" name="egs_save_settings" value="1">Save key</button></p>
					</form>
					<div class="egs-callout">
						<p><strong>Site base URL</strong></p>
						<code><?php echo esc_html( $base ); ?></code>
						<p class="egs-muted">Header required on every sync request: <code>X-EGS-Key: <?php echo esc_html( $key ); ?></code></p>
					</div>
				</div>
				<div class="egs-card">
					<h2>Server totals</h2>
					<div class="egs-stat-grid">
						<?php foreach ( $counts as $res => $n ) : ?>
							<div class="egs-mini-stat">
								<span class="egs-num"><?php echo esc_html( number_format_i18n( $n ) ); ?></span>
								<span class="egs-label"><?php echo esc_html( ucfirst( $res ) ); ?></span>
							</div>
						<?php endforeach; ?>
					</div>
					<p class="egs-muted">These reflect what the WordPress dashboard currently holds. The desktop app pushes its latest changes here on every sync.</p>
				</div>
			</div>
		</div>
		<?php
	}

	/* ----------------------------- Dashboard ----------------------------- */
	public static function render_dashboard() {
		$students   = EGS_Repository::all( 'students' );
		$teachers   = EGS_Repository::all( 'teachers' );
		$classes    = EGS_Repository::all( 'classes' );
		$attendance = EGS_Repository::all( 'attendance' );
		$fees       = EGS_Repository::all( 'fees' );

		// today's attendance
		$today      = gmdate( 'Y-m-d' );
		$today_att  = array_filter( $attendance, fn( $a ) => isset( $a['date'] ) && $a['date'] === $today );
		$present    = count( array_filter( $today_att, fn( $a ) => ( isset( $a['status'] ) ? $a['status'] : '' ) === 'Present' ) );
		$att_rate   = count( $today_att ) ? round( $present / count( $today_att ) * 100 ) : null;

		// enrollment by class
		$enrollment = array();
		foreach ( $classes as $c ) {
			$enrollment[] = array(
				'name'     => isset( $c['name'] ) ? $c['name'] : '',
				'students' => count( array_filter( $students, fn( $s ) => isset( $s['classId'] ) && isset( $c['id'] ) ? $s['classId'] === $c['id'] : false ) ),
			);
		}
		usort( $enrollment, fn( $a, $b ) => strcmp( $a['name'], $b['name'] ) );

		// attendance trend (last 14 days)
		$by_date = array();
		foreach ( $attendance as $a ) {
			$d = isset( $a['date'] ) ? $a['date'] : '';
			if ( ! $d ) {
				continue;
			}
			if ( ! isset( $by_date[ $d ] ) ) {
				$by_date[ $d ] = array( 'present' => 0, 'total' => 0 );
			}
			$by_date[ $d ]['total']++;
			if ( isset( $a['status'] ) && 'Present' === $a['status'] ) {
				$by_date[ $d ]['present']++;
			}
		}
		ksort( $by_date );
		$trend = array_slice( $by_date, -14, null, true );
		$trend_data = array();
		foreach ( $trend as $date => $v ) {
			$trend_data[] = array(
				'date' => gmdate( 'M j', strtotime( $date ) ),
				'rate' => $v['total'] ? round( $v['present'] / $v['total'] * 100 ) : 0,
			);
		}

		// fees
		$fee_status = array( 'Paid' => 0, 'Pending' => 0, 'Overdue' => 0 );
		$collected  = 0;
		$outstanding = 0;
		foreach ( $fees as $f ) {
			$st = isset( $f['status'] ) ? $f['status'] : 'Pending';
			if ( isset( $fee_status[ $st ] ) ) {
				$fee_status[ $st ]++;
			}
			$amount = isset( $f['amount'] ) ? (float) $f['amount'] : 0;
			$paid   = isset( $f['paid'] ) ? (float) $f['paid'] : 0;
			$collected += $paid;
			if ( 'Paid' !== $st ) {
				$outstanding += ( $amount - $paid );
			}
		}

		$recent = EGS_Repository::recent( 'students', 6 );
		$payload = array(
			'enrollment' => $enrollment,
			'trend'      => $trend_data,
			'fees'       => array(
				'Paid'    => $fee_status['Paid'],
				'Pending' => $fee_status['Pending'],
				'Overdue' => $fee_status['Overdue'],
			),
		);
		?>
		<div class="wrap egs-wrap">
			<h1 class="egs-title">School Overview</h1>
			<p class="egs-muted">Latest synced snapshot from the offline app.</p>

			<div class="egs-stat-row">
				<div class="egs-stat"><span class="egs-num"><?php echo esc_html( number_format_i18n( count( $students ) ) ); ?></span><span class="egs-label">Students</span></div>
				<div class="egs-stat"><span class="egs-num"><?php echo esc_html( number_format_i18n( count( $teachers ) ) ); ?></span><span class="egs-label">Teachers</span></div>
				<div class="egs-stat"><span class="egs-num"><?php echo esc_html( number_format_i18n( count( $classes ) ) ); ?></span><span class="egs-label">Classes</span></div>
				<div class="egs-stat"><span class="egs-num"><?php echo null === $att_rate ? '—' : esc_html( $att_rate . '%' ); ?></span><span class="egs-label">Today present</span></div>
			</div>

			<div class="egs-grid egs-grid-3">
				<div class="egs-card egs-span-2">
					<h2>Attendance trend</h2>
					<div class="egs-chart"><canvas id="egs-attendance-chart" height="120"></canvas></div>
				</div>
				<div class="egs-card">
					<h2>Fee collection</h2>
					<div class="egs-chart"><canvas id="egs-fee-chart" height="120"></canvas></div>
					<div class="egs-fin">
						<div><span class="egs-muted">Collected</span><strong class="egs-green">$<?php echo esc_html( number_format_i18n( $collected ) ); ?></strong></div>
						<div><span class="egs-muted">Outstanding</span><strong class="egs-red">$<?php echo esc_html( number_format_i18n( $outstanding ) ); ?></strong></div>
					</div>
				</div>
			</div>

			<div class="egs-grid egs-grid-3">
				<div class="egs-card egs-span-2">
					<h2>Enrollment by class</h2>
					<div class="egs-chart"><canvas id="egs-enrollment-chart" height="110"></canvas></div>
				</div>
				<div class="egs-card">
					<h2>Recent students</h2>
					<ul class="egs-list">
						<?php if ( empty( $recent ) ) : ?>
							<li class="egs-empty">No students synced yet.</li>
						<?php else : ?>
							<?php foreach ( $recent as $s ) : ?>
								<li>
									<span class="egs-avatar"><?php echo esc_html( self::initials( isset( $s['name'] ) ? $s['name'] : '' ) ); ?></span>
									<div class="egs-list-main">
										<span class="egs-name"><?php echo esc_html( isset( $s['name'] ) ? $s['name'] : '—' ); ?></span>
										<span class="egs-muted"><?php echo esc_html( ( isset( $s['rollNo'] ) ? $s['rollNo'] : '' ) . ' · ' . ( isset( $s['className'] ) ? $s['className'] : '' ) ); ?></span>
									</div>
								</li>
							<?php endif; ?>
						<?php endif; ?>
					</ul>
				</div>
			</div>

			<script>window.EGS_DASHBOARD = <?php echo wp_json_encode( $payload ); ?>;</script>
		</div>
		<?php
	}

	/* --------------------------- Resource tables --------------------------- */
	public static function render_students()    { self::render_resource_table( 'students', 'Students', array( 'name' => 'Name', 'rollNo' => 'Roll', 'className' => 'Class', 'gender' => 'Gender', 'guardianName' => 'Guardian', 'status' => 'Status' ) ); }
	public static function render_teachers()    { self::render_resource_table( 'teachers', 'Teachers', array( 'name' => 'Name', 'subject' => 'Subject', 'email' => 'Email', 'phone' => 'Phone', 'status' => 'Status' ) ); }
	public static function render_classes()     { self::render_resource_table( 'classes', 'Classes', array( 'name' => 'Class', 'grade' => 'Grade', 'teacherName' => 'Teacher', 'room' => 'Room', 'capacity' => 'Capacity' ) ); }
	public static function render_attendance()  { self::render_resource_table( 'attendance', 'Attendance', array( 'studentName' => 'Student', 'className' => 'Class', 'date' => 'Date', 'status' => 'Status', 'note' => 'Note' ) ); }
	public static function render_grades()      { self::render_resource_table( 'grades', 'Grades', array( 'studentName' => 'Student', 'subject' => 'Subject', 'examType' => 'Exam', 'score' => 'Score', 'grade' => 'Grade' ) ); }
	public static function render_fees()        { self::render_resource_table( 'fees', 'Fees', array( 'studentName' => 'Student', 'term' => 'Term', 'amount' => 'Amount', 'paid' => 'Paid', 'dueDate' => 'Due', 'status' => 'Status' ) ); }

	private static function render_resource_table( $resource, $title, $columns ) {
		$rows  = EGS_Repository::all( $resource );
		$total = count( $rows );
		$limit = 200;
		$rows  = array_slice( $rows, 0, $limit );
		?>
		<div class="wrap egs-wrap">
			<h1 class="egs-title"><?php echo esc_html( $title ); ?></h1>
			<p class="egs-muted"><?php echo esc_html( number_format_i18n( $total ) ); ?> record<?php echo $total === 1 ? '' : 's'; ?> synced<?php echo $total > $limit ? ' (showing latest ' . $limit . ')' : ''; ?>.</p>
			<div class="egs-card egs-table-card">
				<?php if ( empty( $rows ) ) : ?>
					<div class="egs-empty egs-empty-lg">No <?php echo esc_html( strtolower( $title ) ); ?> synced yet. They will appear here once the offline app syncs.</div>
				<?php else : ?>
					<table class="widefat striped egs-table">
						<thead>
							<tr>
								<?php foreach ( $columns as $label ) : ?>
									<th><?php echo esc_html( $label ); ?></th>
								<?php endforeach; ?>
							</tr>
						</thead>
						<tbody>
							<?php foreach ( $rows as $r ) : ?>
								<tr>
									<?php foreach ( $columns as $key => $label ) : ?>
										<td><?php echo self::render_cell( $key, isset( $r[ $key ] ) ? $r[ $key ] : '' ); ?></td>
									<?php endforeach; ?>
								</tr>
							<?php endforeach; ?>
						</tbody>
					</table>
				<?php endif; ?>
			</div>
		</div>
		<?php
	}

	private static function render_cell( $key, $value ) {
		if ( 'status' === $key && $value ) {
			$tone = '';
			$v    = strtolower( (string) $value );
			if ( in_array( $v, array( 'active', 'present', 'paid' ), true ) ) { $tone = 'egs-badge-green'; }
			elseif ( in_array( $v, array( 'inactive', 'absent', 'overdue' ), true ) ) { $tone = 'egs-badge-red'; }
			else { $tone = 'egs-badge-amber'; }
			return '<span class="egs-badge ' . $tone . '">' . esc_html( $value ) . '</span>';
		}
		if ( 'grade' === $key && $value ) {
			$map = array( 'A' => 'egs-badge-green', 'B' => 'egs-badge-blue', 'C' => 'egs-badge-brand', 'D' => 'egs-badge-amber', 'F' => 'egs-badge-red' );
			$tone = isset( $map[ $value ] ) ? $map[ $value ] : 'egs-badge-amber';
			return '<span class="egs-badge ' . $tone . '">' . esc_html( $value ) . '</span>';
		}
		if ( ( 'amount' === $key || 'paid' === $key ) && '' !== $value ) {
			return '$' . esc_html( number_format_i18n( (float) $value ) );
		}
		if ( 'score' === $key && isset( $value ) && '' !== $value ) {
			return esc_html( number_format_i18n( (float) $value ) );
		}
		return '' === $value ? '<span class="egs-muted">—</span>' : esc_html( $value );
	}

	private static function initials( $name ) {
		$parts = array_filter( explode( ' ', trim( (string) $name ) ) );
		$out   = '';
		foreach ( array_slice( $parts, 0, 2 ) as $p ) {
			$out .= strtoupper( substr( $p, 0, 1 ) );
		}
		return $out ?: '?';
	}
}
