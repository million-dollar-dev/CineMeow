package com.cinemeow.common.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.function.Supplier;

/**
 * Shared declarative transaction boundary service for core domain modules.
 * Keeps external HTTP/Kafka I/O outside database transactions and prevents proxy self-invocation.
 */
@Service
public class TxService {

    @Transactional(propagation = Propagation.REQUIRED, rollbackFor = Exception.class)
    public <T> T execute(Supplier<T> action) {
        return action.get();
    }

    @Transactional(propagation = Propagation.REQUIRED, rollbackFor = Exception.class)
    public void run(Runnable action) {
        action.run();
    }

    @Transactional(propagation = Propagation.REQUIRED, readOnly = true)
    public <T> T executeReadOnly(Supplier<T> action) {
        return action.get();
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
    public <T> T executeRequiresNew(Supplier<T> action) {
        return action.get();
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
    public void runRequiresNew(Runnable action) {
        action.run();
    }
}
