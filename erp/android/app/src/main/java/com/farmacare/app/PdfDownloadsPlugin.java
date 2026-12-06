package com.farmacare.app;

import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.OutputStream;

@CapacitorPlugin(name = "PdfDownloads")
public class PdfDownloadsPlugin extends Plugin {

    @PluginMethod
    public void savePdf(PluginCall call) {

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Se requiere Android 10 o superior para guardar el PDF en Descargas.");
            return;
        }

        String data = call.getString("data");
        String fileName = call.getString("fileName");

        if (data == null || data.isEmpty()) {
            call.reject("No se recibieron los datos del PDF.");
            return;
        }

        if (fileName == null || fileName.trim().isEmpty()) {
            fileName = "FARMACARE_reporte.pdf";
        }

        if (!fileName.toLowerCase().endsWith(".pdf")) {
            fileName += ".pdf";
        }

        Uri pdfUri = null;

        try {
            byte[] pdfBytes = Base64.decode(data, Base64.DEFAULT);

            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
            values.put(MediaStore.MediaColumns.MIME_TYPE, "application/pdf");
            values.put(
                MediaStore.MediaColumns.RELATIVE_PATH,
                Environment.DIRECTORY_DOWNLOADS
            );
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);

            pdfUri = getContext().getContentResolver().insert(
                MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                values
            );

            if (pdfUri == null) {
                call.reject("No se pudo crear el archivo en Descargas.");
                return;
            }

            try (OutputStream outputStream =
                    getContext().getContentResolver().openOutputStream(pdfUri)) {

                if (outputStream == null) {
                    throw new Exception("No se pudo abrir el archivo PDF.");
                }

                outputStream.write(pdfBytes);
                outputStream.flush();
            }

            ContentValues finalValues = new ContentValues();
            finalValues.put(MediaStore.MediaColumns.IS_PENDING, 0);

            getContext().getContentResolver().update(
                pdfUri,
                finalValues,
                null,
                null
            );

            JSObject result = new JSObject();
            result.put("fileName", fileName);
            result.put("uri", pdfUri.toString());

            call.resolve(result);

        } catch (Exception e) {

            if (pdfUri != null) {
                getContext().getContentResolver().delete(
                    pdfUri,
                    null,
                    null
                );
            }

            call.reject("Error al guardar el PDF: " + e.getMessage(), e);
        }
    }
}
