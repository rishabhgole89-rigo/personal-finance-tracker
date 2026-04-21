from flask import Blueprint, request, jsonify, render_template, session, redirect, url_for
from models import db, User, Income, Expense
from sqlalchemy import func

main_bp = Blueprint('main', __name__)

# --- PAGE ROUTES ---
@main_bp.route('/')
def home():
    if 'user_id' in session:
        return redirect(url_for('main.dashboard'))
    return redirect(url_for('main.login_page'))

@main_bp.route('/login')
def login_page():
    return render_template('login.html')

@main_bp.route('/register')
def register_page():
    return render_template('register.html')

@main_bp.route('/dashboard')
def dashboard():
    if 'user_id' not in session:
        return redirect(url_for('main.login_page'))
    return render_template('dashboard.html', username=session.get('username'))

# --- AUTH APIs ---
@main_bp.route('/api/register', methods=['POST'])
def register():
    data = request.json
    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': 'Username already exists'}), 400
    
    new_user = User(username=data['username'])
    new_user.set_password(data['password'])
    db.session.add(new_user)
    db.session.commit()
    return jsonify({'message': 'Account created successfully'})

@main_bp.route('/api/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(username=data['username']).first()
    if user and user.check_password(data['password']):
        session['user_id'] = user.id
        session['username'] = user.username
        return jsonify({'message': 'Login successful'})
    return jsonify({'error': 'Invalid credentials'}), 401

@main_bp.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logged out'})

# --- DATA APIs ---
@main_bp.route('/api/income', methods=['GET', 'POST'])
def handle_income():
    if 'user_id' not in session: return jsonify({'error': 'Unauthorized'}), 401
    uid = session['user_id']

    if request.method == 'POST':
        data = request.json
        new_inc = Income(user_id=uid, date=data['date'], source=data['source'], amount=data['amount'])
        db.session.add(new_inc)
        db.session.commit()
        return jsonify({'message': 'Income added'})

    incomes = Income.query.filter_by(user_id=uid).order_by(Income.date.desc()).all()
    return jsonify([{'date': i.date.strftime('%Y-%m-%d'), 'source': i.source, 'amount': i.amount} for i in incomes])

@main_bp.route('/api/expense', methods=['GET', 'POST'])
def handle_expense():
    if 'user_id' not in session: return jsonify({'error': 'Unauthorized'}), 401
    uid = session['user_id']

    if request.method == 'POST':
        data = request.json
        new_exp = Expense(user_id=uid, date=data['date'], category=data['category'], 
                          amount=data['amount'], payment_mode=data['payment_mode'], note=data.get('note', ''))
        db.session.add(new_exp)
        db.session.commit()
        return jsonify({'message': 'Expense added'})

    expenses = Expense.query.filter_by(user_id=uid).order_by(Expense.date.desc()).all()
    return jsonify([{'date': e.date.strftime('%Y-%m-%d'), 'category': e.category, 'amount': e.amount, 
                     'mode': e.payment_mode, 'note': e.note} for e in expenses])

@main_bp.route('/api/analytics', methods=['GET'])
def analytics():
    if 'user_id' not in session: return jsonify({'error': 'Unauthorized'}), 401
    uid = session['user_id']

    # Category-wise expenses
    cat_data = db.session.query(Expense.category, func.sum(Expense.amount)).filter_by(user_id=uid).group_by(Expense.category).all()
    
    # Monthly expenses (MySQL specific function)
    month_data = db.session.query(func.monthname(Expense.date), func.sum(Expense.amount)).filter_by(user_id=uid).group_by(func.monthname(Expense.date)).all()

    return jsonify({
        'categories': [{'label': c[0], 'value': float(c[1])} for c in cat_data],
        'months': [{'label': m[0], 'value': float(m[1])} for m in month_data]
    })