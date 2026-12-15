package com.mybiblebuddy.app

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

/**
 * Persists saved PDF books, offline journal notes, and reader state in Android internal
 * storage so My Bible Buddy works seamlessly offline with continuous PDF scrolling.
 */
object OfflineStorageManager {
    private const val PREFS_NAME = "mbb_offline_vault"
    private const val KEY_NOTES_JSON = "offline_notes_json"
    private const val KEY_STATE_JSON = "offline_state_json"

    private val pendingMeta = mutableMapOf<String, JSONObject>()

    private fun booksDir(context: Context): File {
        return File(context.filesDir, "offline_books").apply {
            if (!exists()) mkdirs()
        }
    }

    private fun safeId(rawId: String): String {
        val cleaned = rawId.replace(Regex("[^a-zA-Z0-9_-]"), "_").trim('_')
        return if (cleaned.isNotEmpty()) cleaned.take(80) else "book_${System.currentTimeMillis()}"
    }

    fun beginBookSave(context: Context, bookId: String, title: String, author: String): Boolean {
        return try {
            val id = safeId(bookId)
            val partFile = File(booksDir(context), "$id.pdf.part")
            if (partFile.exists()) partFile.delete()
            pendingMeta[id] = JSONObject().apply {
                put("id", id)
                put("rawId", bookId)
                put("title", title.ifBlank { id })
                put("author", author.ifBlank { "Christian Classics" })
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    fun appendBookChunk(context: Context, bookId: String, base64Chunk: String): Boolean {
        return try {
            val id = safeId(bookId)
            val bytes = Base64.decode(base64Chunk, Base64.DEFAULT)
            val partFile = File(booksDir(context), "$id.pdf.part")
            FileOutputStream(partFile, true).use { fos ->
                fos.write(bytes)
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    fun finishBookSave(context: Context, bookId: String): Boolean {
        return try {
            val id = safeId(bookId)
            val dir = booksDir(context)
            val partFile = File(dir, "$id.pdf.part")
            if (!partFile.exists() || partFile.length() <= 0L) return false

            val pdfFile = File(dir, "$id.pdf")
            if (pdfFile.exists()) pdfFile.delete()
            if (!partFile.renameTo(pdfFile)) {
                partFile.copyTo(pdfFile, overwrite = true)
                partFile.delete()
            }

            val meta = pendingMeta.remove(id) ?: JSONObject().apply {
                put("id", id)
                put("rawId", bookId)
                put("title", id)
                put("author", "Christian Classics")
            }
            meta.put("sizeBytes", pdfFile.length())
            meta.put("savedAt", System.currentTimeMillis())

            val metaFile = File(dir, "$id.meta.json")
            metaFile.writeText(meta.toString())
            true
        } catch (_: Exception) {
            false
        }
    }

    fun getBookFile(context: Context, bookId: String): File? {
        val id = safeId(bookId.removeSuffix(".pdf"))
        val file = File(booksDir(context), "$id.pdf")
        return if (file.exists() && file.length() > 0L) file else null
    }

    fun deleteBook(context: Context, bookId: String) {
        val id = safeId(bookId)
        val dir = booksDir(context)
        listOf("$id.pdf", "$id.pdf.part", "$id.meta.json").forEach { name ->
            try {
                File(dir, name).delete()
            } catch (_: Exception) {
            }
        }
    }

    fun importUriAsOfflineBook(context: Context, uri: Uri): JSONObject? {
        return try {
            val displayName = queryDisplayName(context, uri) ?: "Device_Book.pdf"
            val title = displayName.replace(Regex("\\.pdf$", RegexOption.IGNORE_CASE), "").trim()
                .ifBlank { "Device PDF" }
            val id = "device_${safeId(title)}_${Math.abs(uri.toString().hashCode())}"
            val dir = booksDir(context)
            val pdfFile = File(dir, "$id.pdf")

            context.contentResolver.openInputStream(uri)?.use { input ->
                FileOutputStream(pdfFile).use { output ->
                    input.copyTo(output)
                }
            } ?: return null

            if (!pdfFile.exists() || pdfFile.length() <= 0L) return null

            val meta = JSONObject().apply {
                put("id", id)
                put("rawId", id)
                put("title", title)
                put("author", "Device PDF")
                put("sizeBytes", pdfFile.length())
                put("savedAt", System.currentTimeMillis())
                put("isDeviceImport", true)
            }
            File(dir, "$id.meta.json").writeText(meta.toString())
            meta
        } catch (_: Exception) {
            null
        }
    }

    private fun queryDisplayName(context: Context, uri: Uri): String? {
        if (uri.scheme == "file") return uri.lastPathSegment
        return try {
            context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) cursor.getString(0) else null
            }
        } catch (_: Exception) {
            uri.lastPathSegment
        }
    }

    fun listBooksJson(context: Context): String {
        val dir = booksDir(context)
        val items = mutableListOf<JSONObject>()
        val pdfFiles = dir.listFiles { f -> f.isFile && f.name.endsWith(".pdf") } ?: emptyArray()
        for (pdf in pdfFiles) {
            val id = pdf.name.removeSuffix(".pdf")
            val metaFile = File(dir, "$id.meta.json")
            val obj = try {
                if (metaFile.exists()) JSONObject(metaFile.readText()) else JSONObject()
            } catch (_: Exception) {
                JSONObject()
            }
            obj.put("id", id)
            if (!obj.has("title")) obj.put("title", id)
            if (!obj.has("author")) obj.put("author", "Saved Classic")
            obj.put("sizeBytes", pdf.length())
            if (!obj.has("savedAt")) obj.put("savedAt", pdf.lastModified())
            items.add(obj)
        }
        items.sortByDescending { it.optLong("savedAt", 0L) }
        val arr = JSONArray()
        for (item in items) arr.put(item)
        return arr.toString()
    }

    fun getNotesJson(context: Context): String {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_NOTES_JSON, "[]") ?: "[]"
    }

    fun saveNotesJson(context: Context, json: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_NOTES_JSON, json)
            .apply()
    }

    fun getStateJson(context: Context): String {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_STATE_JSON, "{}") ?: "{}"
    }

    fun saveStateJson(context: Context, json: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_STATE_JSON, json)
            .apply()
    }
}
