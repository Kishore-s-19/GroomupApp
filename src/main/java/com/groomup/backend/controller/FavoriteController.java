package com.groomup.backend.controller;

import com.groomup.backend.model.Product;
import com.groomup.backend.service.FavoriteService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    public List<Product> getMyFavorites() {
        return favoriteService.getMyFavorites();
    }

    @PostMapping("/{productId}")
    public List<Product> addFavorite(@PathVariable Long productId) {
        return favoriteService.addFavorite(productId);
    }

    @DeleteMapping("/{productId}")
    public List<Product> removeFavorite(@PathVariable Long productId) {
        return favoriteService.removeFavorite(productId);
    }
}
