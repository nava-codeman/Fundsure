const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

exports.browseNGOs = async (req, res) => {
  try {
    const { search } = req.query;
    const ngos = await db.find('ngos', {});
    const approved = ngos.filter(n => n.status === 'approved');
    const underReview = ngos.filter(n => n.status === 'under_review');

    let result = [...approved, ...underReview];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(n =>
        n.name.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q)
      );
    }

    for (const ngo of result) {
      const user = await db.findById('users', ngo.userId);
      ngo.userName = user ? user.name : 'Unknown';
    }

    res.status(200).json({ ngos: result, verifiedCount: approved.length });
  } catch (error) {
    console.error('Browse NGOs error:', error);
    res.status(500).json({ message: 'Failed to fetch NGOs', error: error.message });
  }
};

exports.searchFundRequests = async (req, res) => {
  try {
    const { search, minAmount, maxAmount } = req.query;
    let fundRequests = await db.find('fundRequests', { status: 'approved' });

    if (search) {
      const q = search.toLowerCase();
      fundRequests = fundRequests.filter(fr =>
        fr.title.toLowerCase().includes(q) ||
        fr.description.toLowerCase().includes(q) ||
        (fr.ngoName && fr.ngoName.toLowerCase().includes(q))
      );
    }
    if (minAmount) {
      const min = parseFloat(minAmount);
      if (!isNaN(min)) fundRequests = fundRequests.filter(fr => fr.amountNeeded >= min);
    }
    if (maxAmount) {
      const max = parseFloat(maxAmount);
      if (!isNaN(max)) fundRequests = fundRequests.filter(fr => fr.amountNeeded <= max);
    }

    for (const fr of fundRequests) {
      const ngo = await db.findById('ngos', fr.ngoId);
      fr.ngoName = ngo ? ngo.name : 'Unknown';
    }

    fundRequests.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    res.status(200).json({ fundRequests });
  } catch (error) {
    console.error('Search fund requests error:', error);
    res.status(500).json({ message: 'Failed to fetch fund requests', error: error.message });
  }
};

exports.getMyDonations = async (req, res) => {
  try {
    let donations = await db.find('donations', { donorId: req.userId });

    for (let donation of donations) {
      const ngo = await db.findById('ngos', donation.ngoId);
      donation.ngoName = ngo ? ngo.name : 'Unknown NGO';
    }

    donations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.status(200).json({ donations });
  } catch (error) {
    console.error('My donations error:', error);
    res.status(500).json({ message: 'Failed to fetch your donations', error: error.message });
  }
};
