package com.opsflow.files;

import com.opsflow.shared.Access;
import com.opsflow.shared.ApiException;
import com.opsflow.shared.TenantContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class FileService {

    private static final Set<String> ALLOWED = Set.of("image/jpeg", "image/png", "image/webp", "text/csv");

    private static final Pattern FOLDER = Pattern.compile("[a-z0-9-]{1,40}");

    private final FileStorage storage;
    private final StoredFileRepository files;

    public FileService(FileStorage storage, StoredFileRepository files) {
        this.storage = storage;
        this.files = files;
    }

    @Transactional
    public FileView upload(MultipartFile file, String folder) {
        Access.requireWrite();
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Envie um arquivo.");
        }
        if (!FOLDER.matcher(folder).matches()) {
            throw ApiException.badRequest("Pasta inválida.");
        }
        String contentType = file.getContentType() == null ? "application/octet-stream" : file.getContentType();
        if (!ALLOWED.contains(contentType)) {
            throw ApiException.badRequest("Tipo de arquivo não suportado.");
        }
        UUID tenantId = TenantContext.requireTenantId();
        String key = tenantId + "/" + folder + "/" + UUID.randomUUID();
        try {
            storage.put(key, file.getBytes(), contentType);
        } catch (IOException ex) {
            throw ApiException.badRequest("Não foi possível ler o arquivo.");
        }
        StoredFile stored = new StoredFile(UUID.randomUUID(), tenantId, key, contentType, file.getSize(), Instant.now());
        files.save(stored);
        return new FileView(stored.getId(), key, contentType, stored.getSizeBytes());
    }

    @Transactional
    public FileView storeBytes(String folder, String filename, byte[] content, String contentType) {
        UUID tenantId = TenantContext.requireTenantId();
        String key = tenantId + "/" + folder + "/" + filename;
        storage.put(key, content, contentType);
        StoredFile stored = new StoredFile(UUID.randomUUID(), tenantId, key, contentType, content.length, Instant.now());
        files.save(stored);
        return new FileView(stored.getId(), key, contentType, stored.getSizeBytes());
    }

    @Transactional(readOnly = true)
    public FileStorage.StoredObject download(String key) {
        UUID tenantId = TenantContext.requireTenantId();
        files.findByTenantIdAndObjectKey(tenantId, key)
                .orElseThrow(() -> ApiException.notFound("Arquivo não encontrado."));
        return storage.get(key);
    }

    public record FileView(UUID id, String key, String contentType, long sizeBytes) {}
}
