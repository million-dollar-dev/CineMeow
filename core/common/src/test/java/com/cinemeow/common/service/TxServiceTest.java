package com.cinemeow.common.service;

import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.lang.reflect.Method;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.*;

class TxServiceTest {

    @Test
    void executeMethods_shouldRunActions() {
        TxService txService = new TxService();
        assertEquals("ok", txService.execute(() -> "ok"));
        assertEquals(42, txService.executeReadOnly(() -> 42));
        assertEquals("new", txService.executeRequiresNew(() -> "new"));

        int[] count = {0};
        txService.run(() -> count[0]++);
        txService.runRequiresNew(() -> count[0]++);
        assertEquals(2, count[0]);
    }

    @Test
    void transactionalAnnotations_shouldHaveExpectedPropagationAndFlags() throws NoSuchMethodException {
        Method execute = TxService.class.getMethod("execute", Supplier.class);
        Transactional executeTx = execute.getAnnotation(Transactional.class);
        assertNotNull(executeTx);
        assertEquals(Propagation.REQUIRED, executeTx.propagation());
        assertFalse(executeTx.readOnly());

        Method executeReadOnly = TxService.class.getMethod("executeReadOnly", Supplier.class);
        Transactional readOnlyTx = executeReadOnly.getAnnotation(Transactional.class);
        assertNotNull(readOnlyTx);
        assertEquals(Propagation.REQUIRED, readOnlyTx.propagation());
        assertTrue(readOnlyTx.readOnly());

        Method executeRequiresNew = TxService.class.getMethod("executeRequiresNew", Supplier.class);
        Transactional requiresNewTx = executeRequiresNew.getAnnotation(Transactional.class);
        assertNotNull(requiresNewTx);
        assertEquals(Propagation.REQUIRES_NEW, requiresNewTx.propagation());
    }
}
