package com.opsflow.files;

import com.opsflow.shared.ApiException;
import com.opsflow.shared.OpsFlowProperties;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

@Component
@ConditionalOnProperty(name = "opsflow.storage.provider", havingValue = "local", matchIfMissing = true)
public class LocalFileStorage implements FileStorage {

    private final Path root;

    public LocalFileStorage(OpsFlowProperties properties) throws IOException {
        this.root = Path.of(properties.storage().localDir()).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    @Override
    public void put(String key, byte[] content, String contentType) {
        try {
            Path target = resolve(key);
            Files.createDirectories(target.getParent());
            Files.write(target, content);
            Files.writeString(target.resolveSibling(target.getFileName() + ".type"), contentType);
        } catch (IOException ex) {
            throw ApiException.badRequest("Não foi possível gravar o arquivo.");
        }
    }

    @Override
    public StoredObject get(String key) {
        try {
            Path target = resolve(key);
            if (!Files.exists(target)) {
                throw ApiException.notFound("Arquivo não encontrado.");
            }
            String type = Files.exists(target.resolveSibling(target.getFileName() + ".type"))
                    ? Files.readString(target.resolveSibling(target.getFileName() + ".type"))
                    : "application/octet-stream";
            return new StoredObject(Files.readAllBytes(target), type);
        } catch (ApiException ex) {
            throw ex;
        } catch (IOException ex) {
            throw ApiException.notFound("Arquivo não encontrado.");
        }
    }

    private Path resolve(String key) {
        Path target = root.resolve(key).normalize();
        if (!target.startsWith(root)) {
            throw ApiException.badRequest("Chave de arquivo inválida.");
        }
        return target;
    }
}
