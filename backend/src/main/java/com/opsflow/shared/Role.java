package com.opsflow.shared;

public enum Role {
    OWNER,
    ADMIN,
    OPERATOR,
    VIEWER;

    public boolean canManageUsers() {
        return this == OWNER || this == ADMIN;
    }

    public boolean canManageBilling() {
        return this == OWNER || this == ADMIN;
    }

    public boolean canWrite() {
        return this != VIEWER;
    }
}
