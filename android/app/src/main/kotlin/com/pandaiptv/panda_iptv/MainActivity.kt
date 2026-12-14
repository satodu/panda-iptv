package com.pandaiptv.panda_iptv

import android.app.AlertDialog
import android.app.UiModeManager
import android.content.Context
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.text.InputType
import android.view.KeyEvent
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.FrameLayout
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private var inputDialog: AlertDialog? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "panda_iptv/native_input")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "prompt" -> showInputDialog(call, result)
                    "isTv" -> result.success(isTv())
                    else -> result.notImplemented()
                }
            }
    }

    /** Android TV, Fire TV, or a TV box without a touchscreen. */
    private fun isTv(): Boolean {
        val uiMode = getSystemService(Context.UI_MODE_SERVICE) as UiModeManager
        return uiMode.currentModeType == Configuration.UI_MODE_TYPE_TELEVISION ||
            packageManager.hasSystemFeature(PackageManager.FEATURE_LEANBACK) ||
            packageManager.hasSystemFeature("amazon.hardware.fire_tv") ||
            !packageManager.hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN)
    }

    /** Text input made only of Android views, for TVs where the keyboard ignores the D-pad over Flutter. */
    private fun showInputDialog(call: MethodCall, result: MethodChannel.Result) {
        if (inputDialog != null) {
            result.success(null)
            return
        }

        val input = EditText(this).apply {
            setSingleLine(true)
            inputType = InputType.TYPE_CLASS_TEXT or when (call.argument<String>("type")) {
                "password" -> InputType.TYPE_TEXT_VARIATION_PASSWORD
                "url" -> InputType.TYPE_TEXT_VARIATION_URI
                else -> InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            }
            imeOptions = EditorInfo.IME_ACTION_DONE or EditorInfo.IME_FLAG_NO_EXTRACT_UI
            hint = call.argument<String>("hint")
            setText(call.argument<String>("value"))
            setSelection(text.length)
        }

        val padding = (20 * resources.displayMetrics.density).toInt()
        val container = FrameLayout(this).apply {
            setPadding(padding, 0, padding, 0)
            addView(input)
        }

        var confirmed = false
        val dialog = AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
            .setTitle(call.argument<String>("title"))
            .setView(container)
            .setPositiveButton(call.argument<String>("confirm")) { _, _ -> confirmed = true }
            .setNegativeButton(call.argument<String>("cancel"), null)
            .create()

        input.setOnEditorActionListener { _, actionId, event ->
            val hardwareEnter = event?.keyCode == KeyEvent.KEYCODE_ENTER &&
                event.action == KeyEvent.ACTION_DOWN
            if (actionId == EditorInfo.IME_ACTION_DONE || hardwareEnter) {
                confirmed = true
                dialog.dismiss()
                true
            } else {
                false
            }
        }

        // Every way of closing the dialog ends here, so Flutter gets exactly one reply.
        dialog.setOnDismissListener {
            inputDialog = null
            result.success(if (confirmed) input.text.toString() else null)
        }

        dialog.window?.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE)
        inputDialog = dialog
        dialog.show()
        input.requestFocus()
    }

    override fun onDestroy() {
        inputDialog?.dismiss()
        super.onDestroy()
    }
}
