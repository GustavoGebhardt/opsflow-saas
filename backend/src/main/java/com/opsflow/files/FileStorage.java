package com.opsflow.files;

public interface FileStorage {
    void put(String key, byte[] content, String contentType);
    StoredObject get(String key);

    record StoredObject(byte[] content, String contentType) {}
}
