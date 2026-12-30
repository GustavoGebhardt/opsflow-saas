package com.opsflow;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class FileRulesTest extends AbstractIntegrationTest {

    @Test
    void aFolderCannotLeaveTheTenantPrefix() {
        String token = signup("Pasta Alheia");
        assertThat(upload(token, "/api/files?folder=../outra-empresa", MediaType.IMAGE_PNG)).isEqualTo(400);
        assertThat(upload(token, "/api/files?folder=products", MediaType.IMAGE_PNG)).isEqualTo(200);
    }

    @Test
    void aProductImageMustBeAnImage() {
        String token = signup("Foto Produto");
        String product = createProduct(token, "IMG-1", 1);
        assertThat(upload(token, "/api/products/" + product + "/image", MediaType.valueOf("text/csv"))).isEqualTo(400);
        assertThat(upload(token, "/api/products/" + product + "/image", MediaType.IMAGE_PNG)).isEqualTo(200);
    }

    @Test
    void exportedCellsAreQuotedAndNeverFormulas() {
        String token = signup("Planilha Segura");
        post(token, "/api/products", Map.of("sku", "CSV-9", "name", "=HYPERLINK(\"http://x\",\"a\")",
                "unit", "Caixa, 12", "priceCents", 100, "lowStockThreshold", 1), 201);

        String key = post(token, "/api/products/export", Map.of(), 200).get("key").asString();
        byte[] csv = client.get().uri("/api/files?key=" + key).header("Authorization", "Bearer " + token)
                .exchange().expectStatus().isOk().expectBody().returnResult().getResponseBody();

        assertThat(new String(csv, StandardCharsets.UTF_8))
                .contains("CSV-9,\"'=HYPERLINK(\"\"http://x\"\",\"\"a\"\")\",\"Caixa, 12\",100,0,1\n");
    }

    private int upload(String token, String path, MediaType type) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(type);
        ByteArrayResource content = new ByteArrayResource(new byte[]{1, 2, 3}) {
            @Override
            public String getFilename() {
                return "arquivo";
            }
        };
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", new HttpEntity<>(content, headers));
        return client.post().uri(path).header("Authorization", "Bearer " + token)
                .contentType(MediaType.MULTIPART_FORM_DATA).body(form)
                .exchange().expectBody().returnResult().getStatus().value();
    }
}
