package com.mitelco.bffconsumo.testsupport;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Servidor HTTP falso (puerto 0) para probar los adaptadores: respuesta, retraso y estado configurables,
 * y registro de las peticiones recibidas (ruta y cabecera de correlación).
 */
public final class ServidorFalso implements AutoCloseable {

    public record PeticionRecibida(String ruta, String correlationId) {
    }

    private final HttpServer servidor;
    private final List<PeticionRecibida> peticiones = new CopyOnWriteArrayList<>();
    private final AtomicInteger conteo = new AtomicInteger();
    private volatile int estado = 200;
    private volatile String cuerpo = "[]";
    private volatile long retrasoMs;

    public ServidorFalso() {
        try {
            servidor = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        }
        catch (IOException e) {
            throw new IllegalStateException(e);
        }
        servidor.setExecutor(Executors.newCachedThreadPool());
        servidor.createContext("/", this::atender);
        servidor.start();
    }

    public String url() {
        return "http://127.0.0.1:" + servidor.getAddress().getPort();
    }

    public int puerto() {
        return servidor.getAddress().getPort();
    }

    public ServidorFalso responde(int estado, String cuerpo) {
        this.estado = estado;
        this.cuerpo = cuerpo;
        return this;
    }

    public ServidorFalso conRetrasoMs(long retrasoMs) {
        this.retrasoMs = retrasoMs;
        return this;
    }

    public void reiniciar() {
        estado = 200;
        cuerpo = "[]";
        retrasoMs = 0;
        peticiones.clear();
        conteo.set(0);
    }

    public int totalPeticiones() {
        return conteo.get();
    }

    public List<PeticionRecibida> peticiones() {
        return List.copyOf(peticiones);
    }

    private void atender(HttpExchange intercambio) throws IOException {
        conteo.incrementAndGet();
        peticiones.add(new PeticionRecibida(intercambio.getRequestURI().getPath(),
                intercambio.getRequestHeaders().getFirst("X-Correlation-Id")));
        try {
            if (retrasoMs > 0) {
                Thread.sleep(retrasoMs);
            }
            var bytes = cuerpo.getBytes(StandardCharsets.UTF_8);
            intercambio.getResponseHeaders().add("Content-Type", "application/json");
            intercambio.sendResponseHeaders(estado, bytes.length == 0 ? -1 : bytes.length);
            if (bytes.length > 0) {
                intercambio.getResponseBody().write(bytes);
            }
        }
        catch (IOException | InterruptedException e) {
            // el cliente cerró la conexión (timeout): es el comportamiento esperado en las pruebas de lentitud
        }
        finally {
            intercambio.close();
        }
    }

    @Override
    public void close() {
        servidor.stop(0);
    }
}
