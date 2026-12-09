import React, {
  useState,
  useRef,
} from 'react';

import {
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  IconButton,
  Text,
} from 'react-native-paper';

import type {
  Product,
} from '../../models/Product';

import {
  normalizeImageUrl,
} from '../../services/api';

type Props = {
  product: Product;
  onPress: () => void;
  onAddToCart: (origin?: { x: number; y: number }) => void;
};

const formatPrice = (
  price: number,
): string => {
  return `${price.toLocaleString(
    'vi-VN',
  )} đ`;
};

export default function ProductCard({
  product,
  onPress,
  onAddToCart,
}: Props) {
  const imageRef = useRef<View>(null);

  const [imageError, setImageError] =
    useState(false);

  const imageUrl =
    normalizeImageUrl(
      product.image,
    );

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={styles.card}
      onPress={onPress}
    >
      <View ref={imageRef} collapsable={false} style={styles.imageContainer}>
        {imageUrl && !imageError ? (
          <Image
            source={{
              uri: imageUrl,
            }}
            style={styles.image}
            resizeMode="contain"
            onError={() =>
              setImageError(true)
            }
          />
        ) : (
          <View style={styles.placeholder}>
            <IconButton
              icon="image-outline"
              iconColor="#6D7A70"
              size={40}
            />

            <Text
              style={
                styles.placeholderText
              }
            >
              No image
            </Text>
          </View>
        )}

        
      </View>

      <Text
        numberOfLines={2}
        style={styles.productName}
      >
        {product.productName}
      </Text>

      <View style={styles.infoRow}>
        <Text
          numberOfLines={1}
          style={styles.infoText}
        >
          Unit: {product.unit}
        </Text>

        <Text
          numberOfLines={1}
          style={styles.infoText}
        >
          Stock: {product.quantityInStock}
        </Text>
      </View>

      <View style={styles.bottomRow}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={styles.price}
        >
          {formatPrice(
            product.salePrice,
          )}
        </Text>

        <IconButton
          icon="plus"
          size={21}
          iconColor="#FFFFFF"
          containerColor="#006D43"
          style={styles.addButton}
          disabled={
            product.quantityInStock <= 0
          }
          onPress={event => {
            event.stopPropagation();
            if (imageRef.current) {
              imageRef.current.measureInWindow((x, y, width, height) => {
                onAddToCart({ x: x + width / 2, y: y + height / 2 });
              });
            } else {
              onAddToCart();
            }
          }}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    minHeight: 270,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor:
      'rgba(188, 202, 190, 0.35)',
    backgroundColor: '#FFFFFF',

    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },

  imageContainer: {
    width: '100%',
    height: 145,
    overflow: 'hidden',
    borderRadius: 10,
    backgroundColor: '#EFF4FF',
  },

  image: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  placeholderText: {
    marginTop: -8,
    color: '#6D7A70',
    fontSize: 12,
  },

  productName: {
    minHeight: 42,
    marginTop: 10,
    color: '#0B1C30',
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },

  infoRow: {
    marginTop: 4,
  },

  infoText: {
    color: '#6D7A70',
    fontSize: 11,
    lineHeight: 16,
  },

  bottomRow: {
    minHeight: 38,
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  price: {
    flexShrink: 1,
    marginRight: 6,
    color: '#006D43',
    fontSize: 17,
    fontWeight: '700',
  },

  addButton: {
    width: 34,
    height: 34,
    margin: 0,
    flexShrink: 0,
  },
});