const mongoose = require('mongoose');

const wishlistItemSchema = new mongoose.Schema({
  medicine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  },
  image: {
    type: String
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
});

const wishlistSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  items: [wishlistItemSchema],
  totalItems: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Method to add item to wishlist
wishlistSchema.methods.addItem = async function(medicine) {
  const existingItemIndex = this.items.findIndex(item =>
    String(item.medicine?._id || item.medicine) === String(medicine._id)
  );

  if (existingItemIndex === -1) {
    this.items.push({
      medicine: medicine._id,
      name: medicine.name,
      price: medicine.price,
      image: medicine.image
    });
    this.totalItems = this.items.length;
    return this.save();
  }

  return this;
};

// Method to remove item from wishlist
wishlistSchema.methods.removeItem = async function(medicineId) {
  this.items = this.items.filter(item =>
    String(item.medicine?._id || item.medicine) !== String(medicineId)
  );
  this.totalItems = this.items.length;
  return this.save();
};

// Method to clear wishlist
wishlistSchema.methods.clearWishlist = async function() {
  this.items = [];
  this.totalItems = 0;
  return this.save();
};

// Method to move item to cart
wishlistSchema.methods.moveToCart = async function(medicineId, userId) {
  const itemIndex = this.items.findIndex(item =>
    String(item.medicine?._id || item.medicine) === String(medicineId)
  );

  if (itemIndex > -1) {
    const item = this.items[itemIndex];
    this.items.splice(itemIndex, 1);
    this.totalItems = this.items.length;

    const Cart = mongoose.model('Cart');
    const cart = await Cart.findOne({ user: userId });

    if (cart) {
      const Medicine = mongoose.model('Medicine');
      const medicine = await Medicine.findById(medicineId);
      await cart.addItem(medicine, 1, medicine.price);
    }

    await this.save();
    return cart;
  }

  return this;
};

// Index for faster queries
wishlistSchema.index({ user: 1 });

module.exports = mongoose.model('Wishlist', wishlistSchema);