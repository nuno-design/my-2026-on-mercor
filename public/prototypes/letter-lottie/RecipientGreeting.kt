// Integration example for Lottie Android. Validate with the app's pinned version.
// Place personal-note.json and Inter-Regular.ttf in app/src/main/assets/.
// The animation file may be in assets or res/raw, as the application prefers.
import android.content.Context
import android.graphics.Paint
import android.graphics.Typeface
import com.airbnb.lottie.FontAssetDelegate
import com.airbnb.lottie.LottieAnimationView
import com.airbnb.lottie.TextDelegate
import org.json.JSONObject
import java.text.Normalizer

class RecipientGreetingController(context: Context, private val view: LottieAnimationView) {
    private val policy = JSONObject(context.assets.open("personal-note.json")
        .bufferedReader().use { it.readText() }).getJSONObject("greeting")
    private val layerName = policy.getString("layerName")
    private val fallback = policy.getString("sourceText")
    private val maxWidth = policy.getDouble("maxWidth").toFloat()
    private val allowed = policy.getJSONArray("supportedCodePoints").let { array ->
        (0 until array.length()).map { array.getInt(it) }.toSet()
    }
    private val typeface = Typeface.createFromAsset(context.assets, "Inter-Regular.ttf")
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        this.typeface = this@RecipientGreetingController.typeface
        textSize = policy.getDouble("fontSize").toFloat() // Composition units, not sp/dp.
    }

    init {
        view.setFontAssetDelegate(object : FontAssetDelegate() {
            override fun fetchFont(family: String): Typeface = typeface
            override fun fetchFont(family: String, style: String, name: String): Typeface = typeface
        })
    }

    // Call on the UI thread; the current animation frame is preserved.
    fun setName(rawName: String): String {
        val name = Normalizer.normalize(rawName, Normalizer.Form.NFC)
            .replace(Regex("[\\x00-\\x1F\\x7F]"), " ")
            .replace(Regex("\\s+"), " ").trim()
        var offset = 0
        while (offset < name.length) {
            val codePoint = name.codePointAt(offset)
            require(codePoint in allowed) { "The bundled font does not support this name." }
            offset += Character.charCount(codePoint)
        }
        var shortened = name
        var greeting = if (name.isEmpty()) fallback else "Hi $name,"
        while (shortened.isNotEmpty() && paint.measureText(greeting) > maxWidth) {
            shortened = shortened.substring(0, shortened.offsetByCodePoints(shortened.length, -1))
            greeting = "Hi $shortened…,"
        }
        val replacement = greeting
        view.setTextDelegate(object : TextDelegate(view) {
            override fun getText(layer: String, input: String): String =
                if (layer == layerName) replacement else input
        })
        // Retain the complete name for accessibility if the displayed name shortens.
        return greeting
    }
}
