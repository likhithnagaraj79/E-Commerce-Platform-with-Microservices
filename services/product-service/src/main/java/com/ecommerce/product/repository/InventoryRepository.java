package com.ecommerce.product.repository;

import com.ecommerce.product.model.Inventory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface InventoryRepository extends JpaRepository<Inventory, UUID> {

    Optional<Inventory> findByProductId(UUID productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Inventory i WHERE i.product.id = :productId")
    Optional<Inventory> findByProductIdForUpdate(UUID productId);

    @Modifying
    @Query("UPDATE Inventory i SET i.reserved = i.reserved + :qty WHERE i.product.id = :productId AND (i.quantity - i.reserved) >= :qty")
    int reserveStock(UUID productId, int qty);

    @Modifying
    @Query("UPDATE Inventory i SET i.reserved = i.reserved - :qty, i.quantity = i.quantity - :qty WHERE i.product.id = :productId")
    int confirmReservation(UUID productId, int qty);

    @Modifying
    @Query("UPDATE Inventory i SET i.reserved = i.reserved - :qty WHERE i.product.id = :productId")
    int releaseReservation(UUID productId, int qty);
}
