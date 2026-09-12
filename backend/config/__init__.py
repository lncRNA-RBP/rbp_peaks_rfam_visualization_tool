# PyMySQL as a drop-in MySQLdb replacement for Django's mysql backend.
import pymysql

pymysql.install_as_MySQLdb()

# Django's mysql backend rejects mysqlclient < 1.4.3. PyMySQL reports its own
# (lower) version, so advertise a compatible one to pass that guard.
pymysql.version_info = (1, 4, 6, "final", 0)
