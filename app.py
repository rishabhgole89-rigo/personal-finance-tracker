# for future execution of web application, use window+R and type services.msc, then find MySQL and start the service.
#  After that, open cmd check mysql --version if version exists,
#  then type mysql -u root -p and enter password Jnvm@12345 to access MySQL shell.
#  Then show databases; to see the list of databases, and create database finance_db if not exists.

from flask import Flask
from models import db
from routes import main_bp

app = Flask(__name__)
app.secret_key = 'your-secure-secret-key' # Required for session management

# MySQL Connection (Make sure to install pymysql: pip install pymysql)
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:Jnvm%4012345@localhost/finance_db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)
app.register_blueprint(main_bp)

if __name__ == "__main__":
    with app.app_context():
        # Creates tables automatically if they don't exist
        db.create_all()
    app.run(debug=True)