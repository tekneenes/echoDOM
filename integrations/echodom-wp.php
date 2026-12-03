<?php
/**
 * Plugin Name: EchoDOM Accessibility Reader
 * Plugin URI:  https://github.com/tekneenes/echoDOM
 * Description: Zero-dependency multilingual screen-reader, keyboard navigation, and A+/A- text zoom accessibility layer for WordPress.
 * Version:     1.8.0
 * Author:      Enes Tekne
 * License:     CC BY 4.0
 * License URI: https://creativecommons.org/licenses/by/4.0/
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'ECHODOM_WP_VERSION', '1.8.0' );

add_action( 'wp_enqueue_scripts', function () {
	$locale   = get_locale();
	$lang     = substr( $locale, 0, 2 );
	$supported = array(
		'tr', 'en', 'de', 'fr', 'es', 'it', 'pt', 'ru', 'ar', 'nl',
		'ja', 'ko', 'zh', 'hi', 'bn', 'ur', 'fa', 'he', 'id', 'ms',
		'vi', 'th', 'pl', 'uk', 'cs', 'sk', 'hu', 'ro', 'bg', 'el',
		'sv', 'no', 'nb', 'nn', 'da', 'fi', 'hr', 'sr', 'sl', 'lt',
		'lv', 'et', 'ca', 'gl', 'eu', 'af', 'sw', 'ta', 'te', 'az',
	);
	$ui_lang  = in_array( $lang, $supported, true ) ? ( in_array( $lang, array( 'nb', 'nn' ), true ) ? 'no' : $lang ) : 'en';

	wp_enqueue_script(
		'echodom',
		'https://cdn.jsdelivr.net/gh/tekneenes/echoDOM@v' . ECHODOM_WP_VERSION . '/echodom.min.js',
		array(),
		ECHODOM_WP_VERSION,
		array(
			'strategy'  => 'defer',
			'in_footer' => true,
		)
	);

	$config = array(
		'lang'            => $ui_lang,
		'widgetPosition'  => apply_filters( 'echodom_widget_position', 'bottom-right' ),
		'modes'           => apply_filters( 'echodom_modes', array(
			'click'    => true,
			'keyboard' => true,
			'widget'   => true,
			'zoom'     => true,
		) ),
	);

	wp_add_inline_script(
		'echodom',
		'window.addEventListener("DOMContentLoaded",function(){if(window.EchoDOM){window.EchoDOM.init(' . wp_json_encode( $config ) . ');}});'
	);
} );

add_action( 'wp_footer', function () {
	if ( ! apply_filters( 'echodom_show_attribution', true ) ) {
		return;
	}
	echo '<p class="echodom-attribution" style="font-size:12px;opacity:.75;text-align:center;margin:8px 0;">';
	echo 'Accessibility reader powered by <a href="https://github.com/tekneenes/echoDOM" target="_blank" rel="noopener noreferrer">EchoDOM</a> ';
	echo '(<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>).';
	echo '</p>';
} );
