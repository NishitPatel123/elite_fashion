const User = require('../models/User');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');
const bcrypt = require('bcryptjs');

exports.updateProfile = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const user = await MockDB.findOne('users', { _id: req.user._id });
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const updated = {
        name: req.body.name || user.name,
        phone: req.body.phone || user.phone
      };

      if (req.body.password) {
        updated.password = await bcrypt.hash(req.body.password, 10);
      }

      const saved = await MockDB.findByIdAndUpdate('users', user._id, updated);
      return res.json({
        _id: saved._id,
        name: saved.name,
        email: saved.email,
        phone: saved.phone,
        role: saved.role
      });
    }

    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.phone = req.body.phone || user.phone;
      
      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addAddress = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const user = await MockDB.findOne('users', { _id: req.user._id });
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const addresses = Array.isArray(user.addresses) ? user.addresses : [];
      if (req.body.isDefault) {
        addresses.forEach((addr) => {
          addr.isDefault = false;
        });
      }

      const newAddress = {
        _id: Date.now().toString(),
        ...req.body
      };

      addresses.push(newAddress);
      const saved = await MockDB.findByIdAndUpdate('users', user._id, { addresses });
      return res.status(201).json(saved.addresses || []);
    }

    const user = await User.findById(req.user._id);

    if (req.body.isDefault) {
      user.addresses.forEach(addr => addr.isDefault = false);
    }

    user.addresses.push(req.body);
    await user.save();

    res.status(201).json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateAddress = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const user = await MockDB.findOne('users', { _id: req.user._id });
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const addresses = Array.isArray(user.addresses) ? user.addresses : [];
      const address = addresses.find((addr) => addr._id === req.params.addressId);

      if (!address) {
        return res.status(404).json({ message: 'Address not found' });
      }

      if (req.body.isDefault) {
        addresses.forEach((addr) => {
          addr.isDefault = false;
        });
      }

      Object.assign(address, req.body);
      const saved = await MockDB.findByIdAndUpdate('users', user._id, { addresses });
      return res.json(saved.addresses || []);
    }

    const user = await User.findById(req.user._id);
    const address = user.addresses.id(req.params.addressId);

    if (!address) {
      return res.status(404).json({ message: 'Address not found' });
    }

    if (req.body.isDefault) {
      user.addresses.forEach(addr => addr.isDefault = false);
    }

    Object.assign(address, req.body);
    await user.save();

    res.json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteAddress = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const user = await MockDB.findOne('users', { _id: req.user._id });
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const addresses = Array.isArray(user.addresses) ? user.addresses : [];
      const filtered = addresses.filter((addr) => addr._id !== req.params.addressId);
      await MockDB.findByIdAndUpdate('users', user._id, { addresses: filtered });
      return res.json({ message: 'Address deleted successfully' });
    }

    const user = await User.findById(req.user._id);
    user.addresses = user.addresses.filter(addr => addr._id.toString() !== req.params.addressId);
    await user.save();

    res.json({ message: 'Address deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAddresses = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const user = await MockDB.findOne('users', { _id: req.user._id });
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      return res.json(user.addresses || []);
    }

    const user = await User.findById(req.user._id);
    res.json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
