const bcrypt = require('bcryptjs');
const db = require('../models');
const MENU = {
  Starters: [['Paneer Tikka', 260, 'Smoky tandoor cubes'], ['Veg Spring Rolls', 180, 'Crispy, with dip'], ['Chicken 65', 290, 'Hot and spicy', 0], ['Hara Bhara Kebab', 220, 'Spinach and peas'], ['Fish Fingers', 320, 'Golden fried', 0], ['Gobi Manchurian', 200, 'Indo-Chinese style']],
  Mains: [['Hyderabadi Biryani', 340, 'Dum cooked chicken', 0], ['Butter Chicken', 360, 'Rich and creamy', 0], ['Dal Tadka', 210, 'Home style lentils'], ['Paneer Butter Masala', 280, 'Silky tomato gravy'], ['Mutton Rogan Josh', 420, 'Slow cooked', 0], ['Veg Pulao', 190, 'Fragrant basmati']],
  Breads: [['Butter Naan', 55, 'Fresh from tandoor'], ['Garlic Naan', 65, 'Fresh from tandoor'], ['Tandoori Roti', 30, 'Whole wheat'], ['Masala Dosa', 140, 'Crisp, with chutney'], ['Plain Dosa', 110, 'Crisp, with chutney'], ['Lachha Paratha', 60, 'Flaky layers']],
  Desserts: [['Gulab Jamun', 110, 'Two pieces, warm'], ['Ice Cream', 120, 'Vanilla scoop'], ['Rasmalai', 140, 'Chilled and soft'], ['Walnut Brownie', 150, 'With chocolate sauce'], ['Kheer', 100, 'Creamy rice pudding']],
  Drinks: [['Masala Chai', 40, 'Hot and strong'], ['Fresh Lime Soda', 80, 'Sweet or salted'], ['Mango Lassi', 110, 'Chilled'], ['Cold Coffee', 120, 'Thick and frothy'], ['Buttermilk', 50, 'Spiced'], ['Soft Drink', 60, '300 ml']]
};
module.exports = {
  async up() {
    const r = await db.Restaurant.create({ name: 'Bluebell Kitchen & Bar', slug: 'bluebell-demo', address: 'Lal Bahadur Nagar, Hyderabad', phone: '+91 90000 00000' });
    const hash = await bcrypt.hash('password123', 10);
    await db.User.bulkCreate([
      { restaurant_id: r.id, name: 'Owner', email: 'owner@bluebell.com', password_hash: hash, role: 'owner' },
      { restaurant_id: r.id, name: 'Cashier', email: 'cashier@bluebell.com', password_hash: hash, role: 'cashier' },
      { restaurant_id: r.id, name: 'Chef', email: 'kitchen@bluebell.com', password_hash: hash, role: 'kitchen' }
    ]);
    let order = 0;
    for (const [cat, items] of Object.entries(MENU)) {
      const c = await db.Category.create({ restaurant_id: r.id, name: cat, sort_order: ++order });
      await db.MenuItem.bulkCreate(items.map((i, n) => ({ restaurant_id: r.id, category_id: c.id, name: i[0], price: i[1], description: i[2], is_veg: i[3] !== 0, sort_order: n })));
    }
    await db.DiningTable.bulkCreate(Array.from({ length: 8 }, (_, i) => ({ restaurant_id: r.id, name: `T${i + 1}`, seats: 4 })));
  },
  async down(q) { await q.bulkDelete('restaurants', { slug: 'bluebell-demo' }); }
};
